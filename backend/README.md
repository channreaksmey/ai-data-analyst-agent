# FAKERS AI Data Analyst — services-first backend

FastAPI/Uvicorn + PostgreSQL 17 + SeaweedFS S3-compatible object storage. The Vue frontend remains separate.

## Start the application

```bash
python3 backend/scripts/setup.py
# Creates the repository-root .env with random credentials and generates docker/s3-config.json

docker compose up -d --build

docker compose ps
curl http://127.0.0.1:8000/api/v1/healthz
```

Open the frontend at http://127.0.0.1:8080. Open API docs at http://127.0.0.1:8000/docs. The frontend currently uses its mock data/analysis implementation; the API is available separately.

PostgreSQL is reachable from the Mac at `127.0.0.1:5433` and inside Compose at `postgres:5432`. S3 is reachable at `127.0.0.1:8333` and inside Compose at `object-storage:8333`. These ports, and the backend port, bind to loopback only. The frontend's `/api/` path is proxied to the backend within Compose.

Uploading a dataset writes **file bytes to the S3 service** and **file metadata to PostgreSQL**. No application upload directory exists. Persistent Docker-managed volumes (`postgres_data`, `object_data`) are used by those services; this is self-hosted storage, not off-machine cloud storage. For a fully remote storage service, change S3_ENDPOINT_URL and credentials to a managed S3-compatible provider. Never commit credentials.

### Quick upload

```bash
curl -F 'file=@examples/sample_sales.csv' http://127.0.0.1:8000/api/v1/datasets
```

### Run tests without services

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
pytest -q
```

The test suite replaces PostgreSQL with a temporary SQLite database and S3 calls with an in-memory fake. End-to-end container startup requires Docker and network image pulls and has not been executed in the packaging environment.

### Security / production notes

This is a local development setup. Add authentication, rate limiting, content scanning, database migrations (Alembic), external backup and TLS before public deployment. Objects are private and accessed through the backend. Do not directly expose DB or S3 ports to the internet. Upload parsing uses request memory up to 20 MB and the framework may temporarily spool multipart bodies; production should implement streaming to object storage for larger files.
