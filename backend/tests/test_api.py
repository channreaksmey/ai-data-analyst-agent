import os
os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/ai_analyst_test_bootstrap.db")
import pytest
from fastapi.testclient import TestClient

@pytest.fixture
def client(tmp_path, monkeypatch):
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    import app.db as database
    import app.main as main
    fake={}
    monkeypatch.setattr(main.storage,'ensure_bucket',lambda:None)
    monkeypatch.setattr(main.storage,'put_file',lambda key,data,mime:fake.__setitem__(key,data))
    monkeypatch.setattr(main.storage,'read_file',lambda key:fake[key])
    monkeypatch.setattr(main.storage,'delete_file',lambda key:fake.pop(key,None))
    engine=create_engine(f'sqlite:///{tmp_path / "test.db"}',connect_args={'check_same_thread':False})
    database.Base.metadata.create_all(engine)
    session_factory=sessionmaker(bind=engine)
    def override():
        with session_factory() as db: yield db
    main.app.dependency_overrides[main.db_session]=override
    with TestClient(main.app) as c:yield c
    main.app.dependency_overrides.clear();engine.dispose()

def upload(client):
    return client.post('/api/v1/datasets',files={'file':('sales.csv',b'product,revenue\nA,10\nB,20\nA,5\n','text/csv')})

def test_health(client):
    assert client.get('/api/v1/healthz').json()['status']=='ok'

def test_upload_profile_preview(client):
    r=upload(client);assert r.status_code==201,r.text
    d=r.json();assert d['rows']==3 and d['columns']==2
    assert len(client.get(f"/api/v1/datasets/{d['id']}/preview").json()['rows'])==3

def test_groupby_and_history(client):
    id=upload(client).json()['id']
    result=client.post(f'/api/v1/datasets/{id}/analyze',json={'operation':'top_n','column':'product','value_column':'revenue','aggregation':'sum'}).json()
    assert result['results'][0]=={'product':'B','value':20}
    assert len(client.get(f'/api/v1/datasets/{id}/analyses').json())==1

def test_reject_wrong_file_type(client):
    assert client.post('/api/v1/datasets',files={'file':('notebook.exe',b'bad','application/octet-stream')}).status_code==415

def test_invalid_column(client):
    id=upload(client).json()['id']
    assert client.post(f'/api/v1/datasets/{id}/analyze',json={'operation':'group_by','column':'missing','value_column':'revenue'}).status_code==422

def test_delete(client):
    id=upload(client).json()['id']
    assert client.delete(f'/api/v1/datasets/{id}').status_code==204
    assert client.get(f'/api/v1/datasets/{id}').status_code==404

def test_reject_oversized(client,monkeypatch):
    import app.main as main
    monkeypatch.setattr(main,'MAX_UPLOAD_BYTES',4)
    assert upload(client).status_code==413
