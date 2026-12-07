import json, os, secrets
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
p=ROOT/'.env'
if not p.exists():
    values={
      'POSTGRES_DB':'analyst_db','POSTGRES_USER':'analyst',
      'POSTGRES_PASSWORD':secrets.token_urlsafe(28),
      'S3_ACCESS_KEY':'analyst'+secrets.token_hex(10),
      'S3_SECRET_KEY':secrets.token_urlsafe(35),
      'S3_BUCKET':'analyst-datasets', 'MAX_UPLOAD_BYTES':'20971520','MAX_ROWS':'50000',
      'CORS_ORIGINS':'http://localhost:5173,http://127.0.0.1:5173'}
    p.write_text(''.join(f'{k}={v}\n' for k,v in values.items()))
    print('Created .env with random local development credentials')
else:
    values=dict(line.split('=',1) for line in p.read_text().splitlines() if '=' in line and not line.startswith('#'))
config={'identities':[{'name':'analyst-api',
                     'credentials':[{'accessKey':values['S3_ACCESS_KEY'],'secretKey':values['S3_SECRET_KEY']}],
                     'actions':['Admin','Read','List','Write']} ]}
c=ROOT/'docker'/'s3-config.json';c.parent.mkdir(parents=True,exist_ok=True)
c.write_text(json.dumps(config,indent=2))
print('Configured authenticated S3 storage. Both .env and docker/s3-config.json must remain private.')
