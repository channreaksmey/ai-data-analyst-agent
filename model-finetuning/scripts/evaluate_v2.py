"""Honest V1-vs-V2 raw-plan evaluation; no scores are calculated on repaired outputs."""
from __future__ import annotations
import argparse,csv,json,sys
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from nl2vis.planner import FIELDS, parse_json_response, validate_plan, PlanError

def score_one(pred,gold,columns):
    pred=pred or {}
    cols=lambda obj:(obj.get('x_column'),obj.get('y_column'),obj.get('color_column'))
    groups=lambda obj:(obj.get('group_by'),obj.get('time_granularity'),obj.get('derived_metric'))
    scores=dict(
        json_valid=bool(pred),
        chart_ok=pred.get('chart_type')==gold['chart_type'],
        intent_ok=pred.get('intent')==gold['intent'],
        columns_ok=cols(pred)==cols(gold),
        aggregation_ok=pred.get('aggregation')==gold['aggregation'],
        grouping_ok=groups(pred)==groups(gold),
        clarification_ok=pred.get('needs_clarification')==gold['needs_clarification'],
        raw_full_plan_ok=all(k in pred and pred[k]==gold[k] for k in FIELDS),
        executable=False,
    )
    if pred:
        try:validate_plan(pred,columns,repair_grouping=True);scores['executable']=True
        except PlanError:pass
    return scores

def main():
    p=argparse.ArgumentParser();p.add_argument('--project',type=Path,default=ROOT);p.add_argument('--test',choices=['original24','generated'],default='original24');p.add_argument('--max-cases',type=int,default=24);a=p.parse_args()
    root=a.project.resolve()
    import torch
    if not torch.cuda.is_available():raise RuntimeError('Evaluation requires an NVIDIA CUDA GPU.')
    import os
    os.environ.setdefault('HF_HUB_DOWNLOAD_TIMEOUT', '120')
    os.environ.setdefault('HF_HUB_ETAG_TIMEOUT', '30')
    from transformers import AutoTokenizer,AutoModelForCausalLM
    from peft import PeftModel
    src=root/'data/evaluation'/('independent_test_24.jsonl' if a.test=='original24' else 'generated_holdout_v2.jsonl')
    tests=[json.loads(x) for x in src.read_text(encoding='utf8').splitlines() if x.strip()][:a.max_cases]
    v1=root/'models/qwen25_nl2vis_qlora_pilot';v2=root/'models/qwen25_nl2vis_v2'
    if not (v2/'adapter_model.safetensors').is_file():raise FileNotFoundError(f'V2 adapter missing: {v2}. Run training first.')
    results=[]
    oldcsv=root/'reports/v1_comparison_details.csv'
    # Avoid spending another long GPU run on V1: re-score the ACTUAL saved raw V1 predictions.
    use_saved_v1=a.test=='original24' and oldcsv.is_file()
    if use_saved_v1:
        with oldcsv.open(encoding='utf-8-sig',newline='') as f:
            saved={int(r['test_id']):r for r in csv.DictReader(f) if r['model']=='fine_tuned'}
        for i,ex in enumerate(tests,1):
            if i not in saved:raise ValueError(f'Missing saved V1 prediction #{i}; cannot compare fairly.')
            raw=saved[i]['raw_prediction']
            try:p=parse_json_response(raw)
            except PlanError:p=None
            scores=score_one(p,ex['target'],ex['input']['columns'])
            results.append(dict(model='v1',test_id=i,question=ex['input']['question'],expected_chart=ex['target']['chart_type'],predicted_chart=(p or {}).get('chart_type'),raw_prediction=raw,**scores))
        print(f'Reused and re-scored {len(tests)} saved V1 predictions (no V1 GPU inference).')
    bp=root/'models/qwen_base';base=str(bp) if (bp/'config.json').exists() else 'Qwen/Qwen2.5-1.5B-Instruct'
    tokenizer=AutoTokenizer.from_pretrained(base)
    if not tokenizer.chat_template:
        if not (v2/'chat_template.jinja').exists():raise RuntimeError('Missing tokenizer chat template.')
        tokenizer.chat_template=(v2/'chat_template.jinja').read_text(encoding='utf8')
    model=AutoModelForCausalLM.from_pretrained(base,torch_dtype=torch.bfloat16,device_map={'':0},attn_implementation='eager')
    if use_saved_v1:
        model=PeftModel.from_pretrained(model,str(v2)).eval()
        versions=['v2']
    else:
        if not (v1/'adapter_model.safetensors').is_file():raise FileNotFoundError('Missing V1 adapter.')
        model=PeftModel.from_pretrained(model,str(v1),adapter_name='v1').eval()
        model.load_adapter(str(v2),adapter_name='v2')
        versions=['v1','v2']
    prompt=json.loads((root/'data/finetuning/train_v2.jsonl').read_text(encoding='utf8').splitlines()[0])['messages'][0]['content']
    for model_name in versions:
        if not use_saved_v1:model.set_adapter(model_name)
        for i,ex in enumerate(tests,1):
            msg=[{'role':'system','content':prompt},{'role':'user','content':json.dumps(ex['input'],ensure_ascii=False)}]
            ids=tokenizer.apply_chat_template(msg,tokenize=True,add_generation_prompt=True,return_tensors='pt').to('cuda')
            with torch.inference_mode():out=model.generate(ids,max_new_tokens=256,do_sample=False,pad_token_id=tokenizer.eos_token_id)
            raw=tokenizer.decode(out[0,ids.shape[1]:],skip_special_tokens=True).strip()
            try:plan=parse_json_response(raw)
            except PlanError as e:
                if i==1:raise RuntimeError(f'{model_name} failed its first JSON generation: {raw[:180]!r}. Stop before 24 slow runs.') from e
                plan=None
            metrics=score_one(plan,ex['target'],ex['input']['columns'])
            results.append(dict(model=model_name,test_id=i,question=ex['input']['question'],expected_chart=ex['target']['chart_type'],predicted_chart=(plan or {}).get('chart_type'),raw_prediction=raw,**metrics))
            print(f'{model_name}: {i}/{len(tests)}',end='\r',flush=True)
        print()
    output=root/'data/evaluation';output.mkdir(parents=True,exist_ok=True)
    prefix='v2_comparison_24' if a.test=='original24' else 'v2_comparison_generated'
    with (output/f'{prefix}_details.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(results[0]));writer.writeheader();writer.writerows(results)
    summary=[]
    for name in ('v1','v2'):
        rows=[r for r in results if r['model']==name]
        summary.append(dict(model=name,**{k:round(100*sum(r[k] for r in rows)/len(rows),1) for k in ['json_valid','chart_ok','intent_ok','columns_ok','aggregation_ok','grouping_ok','clarification_ok','raw_full_plan_ok','executable']}))
    with (output/f'{prefix}_summary.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(summary[0]));w.writeheader();w.writerows(summary)
    print(json.dumps(summary,indent=2));print('Saved to:',output)
if __name__=='__main__':main()
