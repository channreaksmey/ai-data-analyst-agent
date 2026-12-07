import io
import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from fastapi import HTTPException
from . import config

def s3_client():
    return boto3.client('s3',endpoint_url=config.S3_ENDPOINT_URL,aws_access_key_id=config.S3_ACCESS_KEY,
                        aws_secret_access_key=config.S3_SECRET_KEY,region_name='us-east-1',
                        config=Config(s3={'addressing_style':'path'},retries={'max_attempts':3,'mode':'standard'}))

def ensure_bucket():
    c=s3_client()
    try:c.head_bucket(Bucket=config.S3_BUCKET)
    except ClientError as exc:
        code=exc.response.get('Error',{}).get('Code','')
        if str(code) not in ('404','NoSuchBucket','NotFound'):
            raise
        c.create_bucket(Bucket=config.S3_BUCKET)

def put_file(key:str,payload:bytes,mime:str):
    s3_client().put_object(Bucket=config.S3_BUCKET,Key=key,Body=payload,ContentType=mime)

def read_file(key:str)->bytes:
    try:return s3_client().get_object(Bucket=config.S3_BUCKET,Key=key)['Body'].read()
    except ClientError as exc:
        if exc.response.get('Error',{}).get('Code') in ('NoSuchKey','404','NotFound'):
            raise HTTPException(404,detail='Stored dataset object was not found') from exc
        raise

def delete_file(key:str):
    s3_client().delete_object(Bucket=config.S3_BUCKET,Key=key)
