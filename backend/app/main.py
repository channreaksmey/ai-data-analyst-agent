from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4
import json
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from .config import MAX_UPLOAD_BYTES, CORS_ORIGINS
from .db import init_db, SessionLocal, Dataset, Analysis
from .data import parse_dataset, profile, json_rows
from .analytics import AnalysisRequest, execute
from . import storage

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    storage.ensure_bucket()
    yield

app=FastAPI(title='FAKERS AI Data Analyst API',version='0.2.0',lifespan=lifespan)
app.add_middleware(CORSMiddleware,allow_origins=CORS_ORIGINS,allow_credentials=False,
                   allow_methods=['GET','POST','DELETE'],allow_headers=['Content-Type'])

def db_session():
    with SessionLocal() as db: yield db

def get_dataset(dataset_id:str,db:Session)->Dataset:
    dataset=db.get(Dataset,dataset_id)
    if dataset is None: raise HTTPException(404,detail='Dataset not found')
    return dataset

def public_dataset(ds:Dataset):
    return {'id':ds.id,'filename':ds.original_filename,'rows':ds.rows,'columns':ds.columns,
            'bytes':ds.bytes,'created_at':ds.created_at.isoformat()}

def load_dataframe(ds:Dataset):
    return parse_dataset(storage.read_file(ds.stored_filename),Path(ds.original_filename).suffix)

@app.get('/api/v1/healthz')
def healthz(): return {'status':'ok','service':'ai-data-analyst-backend'}

@app.get('/api/v1/datasets')
def list_datasets(db:Session=Depends(db_session)):
    return [public_dataset(d) for d in db.query(Dataset).order_by(Dataset.created_at.desc()).all()]

@app.post('/api/v1/datasets',status_code=201)
async def upload_dataset(file:UploadFile=File(...),db:Session=Depends(db_session)):
    original=Path(file.filename or '').name
    suffix=Path(original).suffix.lower()
    if not original or suffix not in {'.csv','.xlsx'}:
        raise HTTPException(415,detail='Only .csv and .xlsx files are supported')
    try:
        # Limit request body in chunks; never persist to local application storage.
        parts=[];size=0
        while chunk:=await file.read(1024*1024):
            size+=len(chunk)
            if size>MAX_UPLOAD_BYTES: raise HTTPException(413,detail='File exceeds size limit')
            parts.append(chunk)
        body=b''.join(parts)
        df=parse_dataset(body,suffix)
        uid=str(uuid4()); key=f'datasets/{uid}{suffix}'
        try:
            storage.put_file(key,body,'text/csv' if suffix=='.csv' else 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            ds=Dataset(id=uid,original_filename=original[:255],stored_filename=key,
                       rows=len(df),columns=len(df.columns),bytes=size)
            db.add(ds);db.commit()
        except Exception:
            db.rollback()
            try:storage.delete_file(key)
            except Exception:pass
            raise
        return {**public_dataset(ds),'profile':profile(df)}
    finally:await file.close()

@app.get('/api/v1/datasets/{dataset_id}')
def dataset_profile(dataset_id:str,db:Session=Depends(db_session)):
    ds=get_dataset(dataset_id,db)
    return {**public_dataset(ds),'profile':profile(load_dataframe(ds))}

@app.get('/api/v1/datasets/{dataset_id}/preview')
def dataset_preview(dataset_id:str,offset:int=0,limit:int=20,db:Session=Depends(db_session)):
    if offset<0 or not 1<=limit<=100: raise HTTPException(422,detail='Invalid pagination')
    ds=get_dataset(dataset_id,db);df=load_dataframe(ds)
    return {'columns':[str(c) for c in df.columns],'rows':json_rows(df.iloc[offset:offset+limit]),
            'total':len(df),'offset':offset,'limit':limit}

@app.post('/api/v1/datasets/{dataset_id}/analyze')
def analyze(dataset_id:str,request:AnalysisRequest,db:Session=Depends(db_session)):
    ds=get_dataset(dataset_id,db)
    result=execute(load_dataframe(ds),request)
    record=Analysis(id=str(uuid4()),dataset_id=dataset_id,operation=request.operation,
                    query_json=request.model_dump_json(),result_json=json.dumps(result))
    db.add(record);db.commit()
    return {'analysis_id':record.id,**result}

@app.get('/api/v1/datasets/{dataset_id}/analyses')
def list_analyses(dataset_id:str,db:Session=Depends(db_session)):
    get_dataset(dataset_id,db)
    records=db.query(Analysis).filter(Analysis.dataset_id==dataset_id).order_by(Analysis.created_at.desc()).all()
    return [{'id':r.id,'operation':r.operation,'request':json.loads(r.query_json),
             'result':json.loads(r.result_json),'created_at':r.created_at.isoformat()} for r in records]

@app.delete('/api/v1/datasets/{dataset_id}',status_code=204)
def delete_dataset(dataset_id:str,db:Session=Depends(db_session)):
    ds=get_dataset(dataset_id,db)
    # Delete remote object first so a failed storage call doesn't hide the remaining object in DB.
    storage.delete_file(ds.stored_filename)
    db.query(Analysis).filter(Analysis.dataset_id==dataset_id).delete()
    db.delete(ds);db.commit()
