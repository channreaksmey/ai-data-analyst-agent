"""Strict, no-eval chart-plan validation. Model output is untrusted input."""
from __future__ import annotations
import json
from typing import Any

FIELDS = ("intent", "chart_type", "x_column", "y_column", "color_column", "aggregation", "group_by", "time_granularity", "derived_metric", "needs_clarification")
CHARTS = {"bar", "pie", "line", "multi_line", "stacked_bar", "scatter", "histogram", "box", "heatmap"}
AGGREGATIONS = {"count", "sum", "mean", "median", "none"}
GRANULARITIES = {"day", "week", "month", "quarter", "year", None}

class PlanError(ValueError):
    pass

def parse_json_response(text: str) -> dict:
    if not isinstance(text,str):raise PlanError('Model output is not text.')
    s=text.strip()
    if s.startswith('```'):
        s=s.split('\n',1)[1] if '\n' in s else ''
        s=s.rsplit('```',1)[0].strip()
    # Tolerate a short lead-in; only accept a self-contained JSON object.
    if not s.startswith('{'):
        start=s.find('{')
        if start<0:raise PlanError('No JSON object in model response.')
        s=s[start:]
    decoder=json.JSONDecoder()
    try:obj,consumed=decoder.raw_decode(s)
    except json.JSONDecodeError as e:raise PlanError(f'Invalid JSON: {e.msg}') from e
    if not isinstance(obj,dict):raise PlanError('Expected a JSON object.')
    return obj

def validate_plan(plan:dict, columns:list[dict], repair_grouping=True)->tuple[dict,list[str]]:
    """Returns validated plan and transparent deterministic grouping repairs.

    No guessed missing x/y/color columns; never uses Python exec/eval or model SQL.
    """
    if not isinstance(plan,dict):raise PlanError('Plan must be a JSON object.')
    unknown=set(plan)-set(FIELDS)
    if unknown:raise PlanError(f'Unexpected plan fields: {sorted(unknown)}')
    p={f:plan.get(f) for f in FIELDS};changes=[]
    names={c['name'] for c in columns}
    types={c['name']:c['type'] for c in columns}
    if not isinstance(p['needs_clarification'],bool):raise PlanError('needs_clarification must be true or false.')
    if p['needs_clarification']:
        # Do not execute any graph from an explicitly ambiguous request.
        p.update(chart_type=None,x_column=None,y_column=None,color_column=None,aggregation='none',group_by=[],time_granularity=None,derived_metric=None)
        return p,['Model requested clarification; no chart was executed.']
    if p['chart_type'] not in CHARTS:raise PlanError(f'Unsupported chart type: {p["chart_type"]!r}')
    if p['aggregation'] not in AGGREGATIONS:raise PlanError('Unsupported aggregation.')
    if p['time_granularity'] not in GRANULARITIES:raise PlanError('Unsupported time granularity.')
    derived=p['derived_metric']
    if derived is not None:
        if not isinstance(derived,dict) or set(derived)!={'name','operation','start_column','end_column'}:raise PlanError('Unsupported derived metric definition.')
        if derived['operation']!='date_difference_days':raise PlanError('Only date_difference_days is supported.')
        if not isinstance(derived['name'],str) or not derived['name'].isidentifier():raise PlanError('Derived metric must have a safe column name.')
        if derived['name'] in names:raise PlanError('Derived column would overwrite a dataset column.')
        for k in ('start_column','end_column'):
            if derived[k] not in names:raise PlanError(f'Derived metric references absent column: {derived[k]}')
            if types[derived[k]]!='temporal':raise PlanError('Duration calculation requires temporal start and end columns.')
    allowed=names|({derived['name']} if derived else set())
    for k in ('x_column','y_column','color_column'):
        if p[k] is not None and (not isinstance(p[k],str) or p[k] not in allowed):raise PlanError(f'{k} references an unknown column: {p[k]!r}')
    if not isinstance(p['group_by'],list) or any(not isinstance(n,str) or n not in names for n in p['group_by']):
        # The model occasionally emits `year(date)` instead of a real column.
        if not repair_grouping:raise PlanError('group_by contains invalid column names.')
        changes.append('Discarded invalid group_by values; grouping inferred from chart axes.')
        p['group_by']=[]
    chart=p['chart_type'];x=p['x_column'];y=p['y_column'];color=p['color_column'];agg=p['aggregation']
    if x is None:raise PlanError('Missing x_column.')
    if chart=='histogram':
        if y is not None or color is not None or agg!='count':raise PlanError('Histogram requires x only and aggregation=count.')
        if types.get(x,'quantitative')!='quantitative':raise PlanError('Histogram x must be quantitative.')
    elif chart=='box':
        if agg!='none':raise PlanError('Box plot requires aggregation=none.')
        if y is None and types.get(x,'quantitative')!='quantitative':raise PlanError('Univariate box x must be quantitative.')
        if y is not None and types.get(y,'quantitative')!='quantitative':raise PlanError('Box y must be quantitative.')
    elif chart=='scatter':
        if y is None or agg!='none':raise PlanError('Scatter needs x and y and aggregation=none.')
        if types.get(x)!='quantitative' or types.get(y)!='quantitative':raise PlanError('Scatter axes must be numeric.')
    elif chart=='heatmap':
        if y is None or color is not None or agg!='count':raise PlanError('Heatmap counts require categorical x and y.')
        if types.get(x)!='qualitative' or types.get(y)!='qualitative':raise PlanError('Heatmap axes must be categorical.')
    else:
        if chart=='pie' and color is not None:raise PlanError('Pie does not use color_column.')
        if chart in {'stacked_bar','multi_line'} and not color:raise PlanError(f'{chart} requires color_column.')
        if chart in {'bar','pie','line'} and color:raise PlanError(f'{chart} cannot use color_column; use multi_line or stacked_bar when appropriate.')
        if agg=='none':raise PlanError('Aggregated bar/line/pie requires count/sum/mean/median.')
        if agg!='count' and (y is None or types.get(y)!='quantitative'):raise PlanError(f'{agg} requires a quantitative y_column.')
        if chart in {'line','multi_line'} and types.get(x)!='temporal':raise PlanError('Line x_column must be temporal.')
    if p['time_granularity'] is not None and types.get(x)!='temporal':raise PlanError('time_granularity requires a date/time x_column.')
    if chart in {'bar','pie','line'}:expected=[x]
    elif chart in {'stacked_bar','multi_line'}:expected=[x,color]
    elif chart=='heatmap':expected=[x,y]
    else:expected=[]
    if p['group_by']!=expected:
        if repair_grouping:
            changes.append(f'Normalized group_by from {p["group_by"]!r} to {expected!r}.')
            p['group_by']=expected
        else:raise PlanError(f'group_by should be {expected!r}.')
    return p,changes
