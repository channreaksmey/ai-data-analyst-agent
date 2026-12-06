"""Convert *validated* plans to Plotly figures and summary tables."""
from __future__ import annotations
import re
import pandas as pd
import plotly.express as px
from .planner import validate_plan,PlanError

MAX_ROWS=40000
MAX_CATEGORIES=35
MAX_SERIES=16


def schema_of(df:pd.DataFrame)->list[dict]:
    schema=[]
    for name in df.columns:
        s=df[name];n=str(name)
        if pd.api.types.is_datetime64_any_dtype(s):kind='temporal'
        elif re.search(r'(^|[_\s])(id|uuid|ref|code|postal|zipcode)(?:$|[_\s])',n,flags=re.I):kind='identifier'
        elif pd.api.types.is_numeric_dtype(s):kind='quantitative'
        else:
            sample=s.dropna().astype(str).str.strip().head(80)
            plausible_date=(bool(re.search(r'(date|dated|time|timestamp|_on$|_at$|^day$|_day$)',n,re.I))
                            or (len(sample)>0 and sample.str.match(r'^\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[T ]|$)').mean()>.8))
            if plausible_date and len(sample)>0 and pd.to_datetime(sample,errors='coerce').notna().mean()>.85:kind='temporal'
            else:kind='qualitative'
        schema.append({'name':n,'type':kind})
    return schema

def read_upload(uploaded_file):
    """Streamlit UploadedFile, Python file object, or BytesIO with .name."""
    name=uploaded_file.name.lower()
    if name.endswith('.csv'): df=pd.read_csv(uploaded_file,low_memory=False)
    elif name.endswith(('.xlsx','.xlsm')): df=pd.read_excel(uploaded_file,engine='openpyxl')
    else:raise ValueError('Only CSV, XLSX and XLSM are supported.')
    if not 0<len(df)<=MAX_ROWS:raise ValueError(f'Dataset must have 1–{MAX_ROWS:,} rows.')
    if not 0<len(df.columns)<=150:raise ValueError('Dataset must have 1–150 columns.')
    df.columns=[str(c).strip() for c in df.columns]
    if not all(df.columns) or not df.columns.is_unique:raise ValueError('Column names must be nonempty and unique.')
    if df.empty:raise ValueError('The dataset is empty.')
    return df

def _limit_groups(frame:pd.DataFrame,col:str,limit:int):
    if frame[col].nunique(dropna=False)<=limit:return frame,False
    top=frame.groupby(col,dropna=False,observed=True).size().nlargest(limit).index
    return frame[frame[col].isin(top)].copy(),True

def plot_plan(df:pd.DataFrame, raw_plan:dict, schema:list[dict]|None=None):
    """Return (figure, grouped-data/DataFrame, notes); raises PlanError on unsafe or invalid proposals."""
    if schema is None:schema=schema_of(df)
    plan,notes=validate_plan(raw_plan,schema)
    if plan['needs_clarification']:raise PlanError('The user question is ambiguous; ask for clarification.')
    data=df.copy(deep=False)
    der=plan['derived_metric']
    if der:
        data=data.copy()
        a=pd.to_datetime(data[der['start_column']],errors='coerce')
        b=pd.to_datetime(data[der['end_column']],errors='coerce')
        data[der['name']]=(b-a).dt.total_seconds()/86400
    x=plan['x_column'];y=plan['y_column'];color=plan['color_column'];chart=plan['chart_type'];agg=plan['aggregation']
    if chart in {'histogram','scatter','box'}:
        cols=[c for c in [x,y,color] if c]
        data=data.dropna(subset=cols)
        if data.empty:raise PlanError('No usable records after dropping missing values.')
        if len(data)>5000:
            data=data.sample(5000,random_state=42)
            notes.append('Displayed a reproducible sample of 5,000 rows.')
        if chart=='histogram':fig=px.histogram(data,x=x,nbins=30,title=f'Distribution of {x}')
        elif chart=='scatter':fig=px.scatter(data,x=x,y=y,color=color,title=f'{y} vs {x}')
        else:fig=px.box(data,x=x,y=y,color=color,points='outliers',title=f'Spread of {y or x}')
        return fig,data.head(1000),notes
    if chart=='heatmap':
        data=data.dropna(subset=[x,y]); data,cutx=_limit_groups(data,x,MAX_CATEGORIES);data,cuty=_limit_groups(data,y,MAX_CATEGORIES)
        if data.empty:raise PlanError('No usable data for heatmap.')
        table=pd.crosstab(data[y],data[x])
        fig=px.imshow(table,aspect='auto',text_auto=True,title=f'Counts: {x} × {y}')
        fig.update_layout(xaxis_title=x,yaxis_title=y)
        if cutx or cuty:notes.append('Heatmap limited to most frequent categories.')
        return fig,table.reset_index(),notes
    source_x=x
    if plan['time_granularity']:
        data=data.copy()
        dates=pd.to_datetime(data[x],errors='coerce')
        gran=plan['time_granularity'];freq={'day':'D','week':'W-SUN','month':'MS','quarter':'QS','year':'YS'}[gran]
        bucket='__nl2vis_time_bucket__'
        while bucket in data.columns:bucket+='_' 
        if gran=='day': data[bucket]=dates.dt.floor('D')
        elif gran=='week': data[bucket]=dates.dt.to_period('W-SUN').dt.start_time
        elif gran=='month': data[bucket]=dates.dt.to_period('M').dt.start_time
        elif gran=='quarter': data[bucket]=dates.dt.to_period('Q').dt.start_time
        else:data[bucket]=dates.dt.to_period('Y').dt.start_time
        x=bucket
    groups=[x]+([color] if color else [])
    required=groups+([y] if y and agg!='count' else [])
    data=data.dropna(subset=required)
    if data.empty:raise PlanError('No valid rows available for grouping.')
    if color:
        data,limited=_limit_groups(data,color,MAX_SERIES)
        if limited:notes.append(f'Limited legend to {MAX_SERIES} most frequent series.')
    if chart in {'bar','pie'}:
        data,limited=_limit_groups(data,x,MAX_CATEGORIES)
        if limited:notes.append(f'Limited chart to {MAX_CATEGORIES} most frequent categories.')
    grouped=data.groupby(groups,dropna=False,observed=True)
    if agg=='count':summary=grouped.size().reset_index(name='value')
    else:summary=getattr(grouped[y],agg)().reset_index(name='value')
    if source_x!=x:summary=summary.rename(columns={x:source_x});x=source_x
    summary=summary.sort_values(x)
    if chart=='bar':fig=px.bar(summary,x=x,y='value',title=f'{agg.capitalize()} by {x}')
    elif chart=='pie':fig=px.pie(summary,names=x,values='value',title=f'{agg.capitalize()} share by {x}')
    elif chart=='line':fig=px.line(summary,x=x,y='value',markers=True,title=f'{agg.capitalize()} by {x}')
    elif chart=='multi_line':fig=px.line(summary,x=x,y='value',color=color,markers=True,title=f'{agg.capitalize()} by {x} and {color}')
    elif chart=='stacked_bar':fig=px.bar(summary,x=x,y='value',color=color,barmode='stack',title=f'{agg.capitalize()} by {x} and {color}')
    else:raise PlanError('Unsupported chart type.')
    fig.update_layout(yaxis_title='Record count' if agg=='count' else f'{agg.capitalize()} of {y}',xaxis_title=x)
    return fig,summary,notes
