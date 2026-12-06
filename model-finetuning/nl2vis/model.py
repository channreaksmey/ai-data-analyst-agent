"""Qwen base + existing PEFT adapter, inference-only."""
from __future__ import annotations
import json
from pathlib import Path

BASE_MODEL='Qwen/Qwen2.5-1.5B-Instruct'

def _load_system_prompt(root:Path)->str:
    with (root/'data/finetuning/train_v2.jsonl').open(encoding='utf8') as f:
        return json.loads(next(f))['messages'][0]['content']

def load_model(root:Path, version:str='v1'):
    import os
    os.environ.setdefault('HF_HUB_DOWNLOAD_TIMEOUT', '120')
    os.environ.setdefault('HF_HUB_ETAG_TIMEOUT', '30')
    import torch
    from transformers import AutoTokenizer,AutoModelForCausalLM
    from peft import PeftModel
    if not torch.cuda.is_available():raise RuntimeError('Qwen inference requires an NVIDIA CUDA GPU. Use the rule-based demo without GPU.')
    location=root/'models/qwen_base'
    base_path=str(location) if (location/'config.json').is_file() else BASE_MODEL
    adapter=root/'models'/('qwen25_nl2vis_v2' if version=='v2' else 'qwen25_nl2vis_qlora_pilot')
    if not (adapter/'adapter_config.json').is_file():raise FileNotFoundError(f'Adapter not found: {adapter}')
    tokenizer=AutoTokenizer.from_pretrained(base_path)
    if not tokenizer.chat_template:
        template=adapter/'chat_template.jinja'
        if not template.is_file():raise RuntimeError('Chat template unavailable; cannot continue safely.')
        tokenizer.chat_template=template.read_text(encoding='utf8')
    model=AutoModelForCausalLM.from_pretrained(base_path,torch_dtype=torch.bfloat16,attn_implementation='eager',device_map={'':0})
    model=PeftModel.from_pretrained(model,str(adapter)).eval()
    return model,tokenizer

def predict(model,tokenizer,columns,question,prompt:str,max_new_tokens=256):
    import torch
    from .planner import parse_json_response
    messages=[{'role':'system','content':prompt},{'role':'user','content':json.dumps({'columns':columns,'question':question},ensure_ascii=False)}]
    ids=tokenizer.apply_chat_template(messages,tokenize=True,add_generation_prompt=True,return_tensors='pt').to(next(model.parameters()).device)
    with torch.inference_mode():out=model.generate(ids,max_new_tokens=max_new_tokens,do_sample=False,pad_token_id=tokenizer.eos_token_id)
    raw=tokenizer.decode(out[0,ids.shape[1]:],skip_special_tokens=True).strip()
    return parse_json_response(raw),raw
