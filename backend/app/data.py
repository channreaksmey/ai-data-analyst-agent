from io import BytesIO
import pandas as pd
from fastapi import HTTPException
from .config import MAX_ROWS

def parse_dataset(contents:bytes, suffix:str)->pd.DataFrame:
    try:
        if suffix.lower()=='.csv':
            df=pd.read_csv(BytesIO(contents),nrows=MAX_ROWS+1,low_memory=False)
        elif suffix.lower()=='.xlsx':
            df=pd.read_excel(BytesIO(contents),sheet_name=0,nrows=MAX_ROWS+1,engine='openpyxl')
        else: raise ValueError('Unsupported file extension')
    except (ValueError, UnicodeError, pd.errors.ParserError, EOFError, OSError, ImportError) as exc:
        raise HTTPException(422,detail=f'Invalid dataset: {str(exc)[:160]}') from exc
    if df.empty or len(df.columns)==0: raise HTTPException(422,detail='Dataset is empty')
    if len(df)>MAX_ROWS: raise HTTPException(413,detail=f'Dataset exceeds {MAX_ROWS} rows')
    if not df.columns.is_unique: raise HTTPException(422,detail='Duplicate column names are not supported')
    return df

def profile(df:pd.DataFrame)->dict:
    return {'rows':int(len(df)),'columns':int(len(df.columns)),
            'missing_cells':int(df.isna().sum().sum()),'duplicate_rows':int(df.duplicated().sum()),
            'schema':[{'name':str(c),'dtype':str(df[c].dtype),'missing':int(df[c].isna().sum())} for c in df.columns]}

def json_rows(df:pd.DataFrame):
    import json
    return json.loads(df.to_json(orient='records',date_format='iso'))
