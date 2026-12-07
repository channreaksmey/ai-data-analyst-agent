from typing import Literal
import pandas as pd
from pydantic import BaseModel, Field
from fastapi import HTTPException
from .data import json_rows

class AnalysisRequest(BaseModel):
    operation: Literal['summary', 'group_by', 'top_n']
    column: str | None = None
    value_column: str | None = None
    aggregation: Literal['sum', 'mean', 'count', 'min', 'max'] = 'sum'
    limit: int = Field(default=10, ge=1, le=100)

def execute(df: pd.DataFrame, req: AnalysisRequest) -> dict:
    if req.operation == 'summary':
        stats = df.describe(include='all').fillna('').astype(str).to_dict()
        return {'operation':'summary','statistics':stats, 'rows':len(df), 'columns':len(df.columns)}
    if not req.column or req.column not in df.columns:
        raise HTTPException(422, detail='A valid group column is required')
    if req.aggregation != 'count':
        if not req.value_column or req.value_column not in df.columns:
            raise HTTPException(422, detail='A valid value_column is required')
        if not pd.api.types.is_numeric_dtype(df[req.value_column]):
            raise HTTPException(422, detail='Value column must be numeric')
        grouped = df.groupby(req.column, dropna=False)[req.value_column].agg(req.aggregation).reset_index(name='value')
    else:
        grouped = df.groupby(req.column, dropna=False).size().reset_index(name='value')
    if req.operation == 'top_n':
        grouped = grouped.sort_values('value', ascending=False).head(req.limit)
    else:
        grouped = grouped.head(100)
    return {'operation':req.operation,'group_column':req.column,'value_column':req.value_column,'aggregation':req.aggregation,'results':json_rows(grouped),'result_count':len(grouped)}
