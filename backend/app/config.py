import os
MAX_UPLOAD_BYTES=int(os.getenv('MAX_UPLOAD_BYTES', str(20*1024*1024)))
MAX_ROWS=int(os.getenv('MAX_ROWS','50000'))
DATABASE_URL=os.getenv('DATABASE_URL','postgresql+psycopg://analyst:analyst_dev@localhost:5433/analyst_db')
S3_ENDPOINT_URL=os.getenv('S3_ENDPOINT_URL','http://localhost:8333')
S3_ACCESS_KEY=os.getenv('S3_ACCESS_KEY','analyst_dev_key')
S3_SECRET_KEY=os.getenv('S3_SECRET_KEY','change_me_before_deploy')
S3_BUCKET=os.getenv('S3_BUCKET','analyst-datasets')
CORS_ORIGINS=[x.strip() for x in os.getenv('CORS_ORIGINS','http://localhost:5173,http://127.0.0.1:5173').split(',') if x.strip()]
