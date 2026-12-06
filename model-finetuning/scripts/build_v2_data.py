"""Generate deterministic, schema-grounded NL->chart datasets.
Uses separate business domains for train/validation/holdout and never reads the old 24-test labels.
"""
from __future__ import annotations
import argparse
import json
import random
from pathlib import Path
from collections import Counter

PROMPT = """You are an AI data visualization planner.

Given dataset columns, semantic types, and a user question:
- Identify the analytical intent.
- Select valid column names.
- Select the appropriate chart type.
- Specify aggregation and grouping operations.
- Use derived metrics only when necessary.
- Request clarification when the question is ambiguous.
- Return only valid JSON."""

# Realistic column synonyms, held out by business domain (not just a random row split).
BANKS = {
    "train": [
        dict(id="retail", metric="order_total_usd", m="order values", metric2="discount_pct", m2="discount rates", category="sales_region", c="sales regions", date="purchased_on", d="purchase dates", group="payment_channel", g="payment channels", start="order_placed_on", end="order_delivered_on", duration="delivery_days", identifier="order_id"),
        dict(id="school", metric="exam_marks", m="exam marks", metric2="study_hours", m2="study hours", category="school_class", c="classes", date="exam_date", d="exam dates", group="study_shift", g="study shifts", start="enrolled_on", end="graduated_on", duration="enrollment_days", identifier="student_id"),
        dict(id="electricity", metric="energy_kwh", m="energy consumption", metric2="outdoor_temp_c", m2="outdoor temperature", category="building_type", c="building types", date="reading_date", d="meter reading dates", group="meter_zone", g="meter zones", start="power_on_at", end="power_off_at", duration="operating_days", identifier="meter_id"),
        dict(id="support", metric="handle_minutes", m="handling times", metric2="quality_score", m2="quality scores", category="helpdesk_team", c="helpdesk teams", date="opened_on", d="ticket opening dates", group="request_priority", g="request priorities", start="issue_opened_at", end="issue_resolved_at", duration="resolution_days", identifier="ticket_id"),
        dict(id="travel", metric="fare_amount", m="fares", metric2="travel_miles", m2="travel distances", category="destination_city", c="destination cities", date="booked_at", d="booking dates", group="ticket_class", g="ticket classes", start="trip_start_at", end="trip_end_at", duration="trip_days", identifier="booking_ref"),
        dict(id="manufacturing", metric="units_produced", m="production quantities", metric2="machine_temp_c", m2="machine temperatures", category="factory_site", c="factory sites", date="shift_day", d="shift dates", group="machine_type", g="machine types", start="batch_started", end="batch_completed", duration="batch_days", identifier="batch_ref"),
    ],
    "validation": [
        dict(id="healthcare", metric="bill_amount_usd", m="hospital bills", metric2="wait_hours", m2="waiting hours", category="care_unit", c="care units", date="visit_day", d="visit dates", group="insurance_plan", g="insurance plans", start="admitted_at", end="discharged_at", duration="hospital_stay_days", identifier="patient_record_id"),
        dict(id="agriculture", metric="crop_yield_tons", m="crop yields", metric2="rainfall_mm", m2="rainfall amounts", category="farm_district", c="farm districts", date="harvest_day", d="harvest dates", group="crop_variety", g="crop varieties", start="planting_day", end="harvest_end_day", duration="growing_days", identifier="field_id"),
    ],
    "holdout": [
        dict(id="telecom", metric="network_bytes", m="network traffic amounts", metric2="latency_ms", m2="latencies", category="server_pool", c="server pools", date="logged_at", d="log dates", group="traffic_protocol", g="network protocols", start="session_started_at", end="session_ended_at", duration="session_days", identifier="request_guid"),
        dict(id="logistics", metric="shipment_weight_kg", m="parcel weights", metric2="route_length_km", m2="route lengths", category="shipping_hub", c="shipping hubs", date="dispatch_day", d="dispatch dates", group="delivery_service", g="delivery services", start="shipment_departed_at", end="shipment_received_at", duration="transit_days", identifier="shipment_id"),
    ],
}

# (family, intent, chart, aggregation, x-role, y-role, color-role, granularity, question templates)
SCENARIOS = [
    ("distribution", "distribution", "histogram", "count", "metric", None, None, None, ["Show the distribution of {m}.", "Plot a histogram of {m}.", "How frequently do different {m} occur?"]),
    ("outliers", "outliers", "box", "none", "metric", None, None, None, ["Show outliers in {m}.", "Use a box plot for {m}.", "Examine the spread and unusual values of {m}."]),
    ("category_counts", "frequency", "bar", "count", "category", None, None, None, ["Count records for each {c}.", "Show how many observations belong to each of the {c}.", "Plot the number of rows by {c}."]),
    ("category_proportion", "proportion", "pie", "count", "category", None, None, None, ["Create a pie chart of {c}.", "Show the percentage share by {c}.", "Display the proportion of records in each of the {c}."]),
    ("sum_by_category", "comparison", "bar", "sum", "category", "metric", None, None, ["Show total {m} for each {c}.", "Compare summed {m} across {c}.", "Plot the sum of {m} by {c}."]),
    ("mean_by_category", "comparison", "bar", "mean", "category", "metric", None, None, ["Compare average {m} across {c}.", "Display mean {m} by {c}.", "Plot the average {m} for every {c}."]),
    ("median_by_category", "comparison", "bar", "median", "category", "metric", None, None, ["Compare median {m} by {c}.", "Show the typical median {m} for each {c}.", "Plot median {m} across {c}."]),
    ("grouped_box", "distribution", "box", "none", "category", "metric", None, None, ["Compare the spread of {m} across {c}.", "Use box plots of {m} by {c}.", "Display {m} distributions for each {c}."]),
    ("numeric_relationship", "relationship", "scatter", "none", "metric2", "metric", None, None, ["Make a scatter plot of {m2} against {m}.", "Does {m2} relate to {m}?", "Plot {m} versus {m2} as points."]),
    ("colored_relationship", "relationship", "scatter", "none", "metric2", "metric", "group", None, ["Plot the relationship between {m2} and {m} colored by {g}.", "Scatter {m} against {m2}, separating {g} by color.", "Show {m} versus {m2} for each {g}."]),
    ("heatmap", "frequency", "heatmap", "count", "category", "group", None, None, ["Count combinations of {c} and {g} with a heatmap.", "Show a frequency heatmap crossing {c} and {g}.", "Display a heatmap of {c} by {g}."]),
    ("daily_counts", "trend", "line", "count", "date", None, None, "day", ["Plot daily observation counts using {d}.", "Show the number of records on each {d}.", "How does daily record frequency change over time?"]),
    ("weekly_counts", "trend", "line", "count", "date", None, None, "week", ["Show weekly record counts by {d}.", "Plot the weekly number of events over {d}.", "How many records are there each week based on {d}?"]),
    ("monthly_counts", "trend", "line", "count", "date", None, None, "month", ["Plot monthly event counts by {d}.", "How many records occur each month based on {d}?", "Show the month-by-month frequency of observations using {d}."]),
    ("monthly_sum", "trend", "line", "sum", "date", "metric", None, "month", ["Plot monthly total {m} by {d}.", "Track the sum of {m} over calendar months.", "Show month-by-month summed {m}."]),
    ("monthly_mean", "trend", "line", "mean", "date", "metric", None, "month", ["Graph the average monthly {m} by {d}.", "Plot the mean {m} per month.", "Track monthly averaged {m} over time."]),
    ("quarterly_sum", "trend", "line", "sum", "date", "metric", None, "quarter", ["Show quarterly total {m} by {d}.", "Plot the sum of {m} per quarter.", "Graph the quarterly {m} totals."]),
    ("stacked_monthly_counts", "comparison", "stacked_bar", "count", "date", None, "group", "month", ["Show monthly record counts stacked by {g}.", "Make a stacked monthly bar chart split by {g}.", "Compare observation volume each month across {g} in stacked bars."]),
    ("stacked_monthly_sum", "comparison", "stacked_bar", "sum", "date", "metric", "group", "month", ["Show monthly total {m} stacked by {g}.", "Display stacked bars for monthly summed {m} split by {g}.", "Compare monthly {m} totals between {g} using stacked bars."]),
    ("multiline_monthly_sum", "trend", "multi_line", "sum", "date", "metric", "group", "month", ["Plot monthly total {m} as separate lines for each {g}.", "Compare summed monthly {m} across {g} with different lines.", "Show multi-line monthly {m} trends by {g}."]),
    ("multiline_monthly_mean", "trend", "multi_line", "mean", "date", "metric", "group", "month", ["Show monthly average {m} as separate lines per {g}.", "Draw monthly mean {m} trends by {g} with multiple lines.", "Compare monthly mean {m} for each {g}."]),
    ("duration_hist", "distribution", "histogram", "count", "duration", None, None, None, ["Plot the number of days between {start} and {end} as a histogram.", "Show the distribution of days from {start} to {end}.", "How long in days between {start} and {end}? Show the distribution."]),
    ("duration_box", "outliers", "box", "none", "duration", None, None, None, ["Show outliers in the number of days from {start} to {end}.", "Plot a box plot for days elapsed between {start} and {end}.", "Analyze variation in elapsed days from {start} to {end}."]),
]
AMBIGUOUS = [
 ("missing_measure", "Which {c} performs best?", ["metric", "category"]),
 ("generic_question", "Make an interesting graph from this data.", ["metric", "category", "date"]),
 ("missing_metric", "Compare customer satisfaction across {c}.", ["category", "date"]),
]
KEYS = ["intent", "chart_type", "x_column", "y_column", "color_column", "aggregation", "group_by", "time_granularity", "derived_metric", "needs_clarification"]

def make_entry(scenario, bank, variant, split):
    family, intent, chart, agg, xrole, yrole, colorrole, gran, patterns = scenario
    r=random.Random(f"{family}-{bank['id']}-{variant}")
    question=patterns[variant%len(patterns)].format(**bank)
    role_names={k:bank[k] for k in ["metric", "metric2", "category", "date", "group", "start", "end", "duration", "identifier"]}
    role_types={"metric":"quantitative", "metric2":"quantitative", "category":"qualitative", "date":"temporal", "group":"qualitative", "start":"temporal", "end":"temporal", "identifier":"identifier"}
    use_roles=[x for x in (xrole,yrole,colorrole) if x and x!="duration"]
    if xrole=="duration": use_roles +=["start","end"]
    use_roles +=["identifier", "notes"]
    cols=[dict(name=role_names[k],type=role_types[k]) for k in dict.fromkeys(use_roles) if k!="notes"]
    cols.append(dict(name=f"{bank['id']}_notes",type="qualitative"))
    r.shuffle(cols)
    derived = dict(name=bank['duration'],operation="date_difference_days",start_column=bank['start'],end_column=bank['end']) if xrole=="duration" else None
    x=role_names[xrole]; y=role_names[yrole] if yrole else None; color=role_names[colorrole] if colorrole else None
    if chart in {"bar","pie","line"}: groups=[x]
    elif chart in {"stacked_bar","multi_line"}: groups=[x,color]
    elif chart=="heatmap": groups=[x,y]
    else: groups=[]
    target=dict(intent=intent,chart_type=chart,x_column=x,y_column=y,color_column=color,aggregation=agg,group_by=groups,time_granularity=gran,derived_metric=derived,needs_clarification=False)
    return dict(source="synthetic_v2",scenario=family,domain=bank['id'],split=split,input=dict(columns=cols,question=question),target=target)

def make_ambig(bank, kind, question, roles, split):
    role_types={"metric":"quantitative","category":"qualitative","date":"temporal"}
    cols=[{"name":bank[r],"type":role_types[r]} for r in roles]+[{"name":bank['identifier'],"type":"identifier"}]
    return dict(source="synthetic_v2", scenario=kind,domain=bank['id'],split=split,input=dict(columns=cols,question=question.format(**bank)),target=dict(intent="clarification",chart_type=None,x_column=None,y_column=None,color_column=None,aggregation="none",group_by=[],time_granularity=None,derived_metric=None,needs_clarification=True))

def to_messages(example):
    return {"messages": [
        {"role":"system","content":PROMPT},
        {"role":"user","content":json.dumps(example["input"],ensure_ascii=False)},
        {"role":"assistant","content":json.dumps(example["target"],ensure_ascii=False)}]}

def write_jsonl(path,rows):
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open("w",encoding="utf8") as f:
        for r in rows:f.write(json.dumps(r,ensure_ascii=False)+"\n")

def validate(e):
    v=e['input']; p=e['target']; names={x['name'] for x in v['columns']}; assert list(p)==KEYS, (e['scenario'],p)
    assert all(k is None or k in names or (p['derived_metric'] and k==p['derived_metric']['name']) for k in [p['x_column'],p['y_column'],p['color_column']])
    assert all(k in names for k in p['group_by'])
    assert p['chart_type'] in {None,'bar','pie','line','multi_line','stacked_bar','scatter','box','histogram','heatmap'}
    if p['derived_metric']:
        assert p['derived_metric']['start_column'] in names and p['derived_metric']['end_column'] in names
    if p['needs_clarification']: assert p['chart_type'] is None

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--project',type=Path,default=Path(__file__).resolve().parents[1]);ap.add_argument('--source',type=Path,default=None,help='Original project root containing pilot train data');args=ap.parse_args()
    target=args.project
    all_data={}
    for split,banks in BANKS.items():
        data=[]
        for b in banks:
            for s in SCENARIOS:
                for i in range(3 if split=='train' else 2): data.append(make_entry(s,b,i,split))
            for kind,text,roles in AMBIGUOUS: data.append(make_ambig(b,kind,text,roles,split))
        assert all(validate(e) is None for e in data)
        all_data[split]=data
    source=args.source
    if source:
        old=source/'data/finetuning/train_pilot.jsonl'
        if old.is_file():
            for line in old.read_text(encoding='utf8').splitlines():
                rec=json.loads(line);inp=json.loads(rec['messages'][1]['content']);gold=json.loads(rec['messages'][2]['content']);example={'input':inp,'target':gold,'scenario':'v1_pilot'}
                assert validate(example) is None
                all_data['train'].append(example)
    # Avoid any duplicates of identical user inputs across splits.
    keys={}
    for split,rows in all_data.items():
        for e in rows:
            k=json.dumps(e['input'],sort_keys=True)
            assert k not in keys, f'Duplicate training/validation/holdout input {split} / {keys.get(k)}'
            keys[k]=split
    r=random.Random(20261202);r.shuffle(all_data['train']);r.shuffle(all_data['validation']);r.shuffle(all_data['holdout'])
    write_jsonl(target/'data/finetuning/train_v2.jsonl',[to_messages(e) for e in all_data['train']]);write_jsonl(target/'data/finetuning/validation_v2.jsonl',[to_messages(e) for e in all_data['validation']]);write_jsonl(target/'data/evaluation/generated_holdout_v2.jsonl',[dict(input=e['input'],target=e['target'],scenario=e['scenario']) for e in all_data['holdout']]);
    stats={s:dict(count=len(v),chart_types=dict(Counter((x['target']['chart_type'] or 'clarification') for x in v)),scenarios=dict(Counter(x['scenario'] for x in v)),domains=sorted({x.get('domain','v1_pilot') for x in v})) for s,v in all_data.items()}
    (target/'reports/data_v2_summary.json').write_text(json.dumps(stats,indent=2),encoding='utf8')
    print(json.dumps({s:len(v) for s,v in all_data.items()},indent=2))
if __name__=='__main__':main()
