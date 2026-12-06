"""Continue the saved V1 LoRA adapter into V2 on a Windows NVIDIA GPU.
Does not overwrite V1. Designed for Qwen 1.5B with 8 GB VRAM (batch=1, len=512).
"""
from __future__ import annotations
import argparse,json,os,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]

def read_rows(path):
    with path.open(encoding='utf8') as f:return [json.loads(s) for s in f if s.strip()]

class ChatData:
    def __init__(self,rows,tokenizer,max_len):
        self.examples=[];too_long=0
        for row in rows:
            messages=row['messages']
            prefix=tokenizer.apply_chat_template(messages[:-1],tokenize=True,add_generation_prompt=True)
            full=tokenizer.apply_chat_template(messages,tokenize=True,add_generation_prompt=False)
            if full[:len(prefix)]!=prefix:
                raise RuntimeError('Chat-template prefix mismatch. Training is intentionally stopped to prevent incorrect labels.')
            if len(full)>max_len or len(prefix)==len(full):
                too_long+=1;continue
            self.examples.append(dict(input_ids=full,attention_mask=[1]*len(full),labels=[-100]*len(prefix)+full[len(prefix):]))
        if not self.examples:raise RuntimeError('No usable examples after token-length filtering.')
        print(f'Usable: {len(self.examples)} / {len(rows)}. Excluded for token length: {too_long}')
    def __len__(self):return len(self.examples)
    def __getitem__(self,i):return self.examples[i]

class Collator:
    def __init__(self,pad):self.pad=pad
    def __call__(self,examples):
        import torch
        maxlen=max(len(ex['input_ids']) for ex in examples)
        def pad(a,v):return a+[v]*(maxlen-len(a))
        return {
            k: torch.tensor([pad(ex[k], v) for ex in examples], dtype=torch.long)
            for k, v in [('input_ids', self.pad), ('attention_mask', 0), ('labels', -100)]
        }

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--project',type=Path,default=ROOT)
    ap.add_argument('--max-length',type=int,default=512)
    ap.add_argument('--epochs',type=float,default=1.0)
    ap.add_argument('--max-steps',type=int,default=-1,help='Debug smoke test; for a full epoch keep -1')
    args=ap.parse_args()
    root=args.project.resolve()
    import torch
    if not torch.cuda.is_available():raise RuntimeError('CUDA GPU not found. Training requires the user’s local RTX 4060.')
    if not torch.cuda.is_bf16_supported():raise RuntimeError('Your GPU must support BF16 for this notebook.')
    os.environ.setdefault('HF_HUB_DOWNLOAD_TIMEOUT', '120')
    os.environ.setdefault('HF_HUB_ETAG_TIMEOUT', '30')
    from transformers import AutoTokenizer,AutoModelForCausalLM,TrainingArguments,Trainer
    from peft import PeftModel
    model_path=root/'models/qwen_base'
    base=str(model_path) if (model_path/'config.json').is_file() else 'Qwen/Qwen2.5-1.5B-Instruct'
    v1=root/'models/qwen25_nl2vis_qlora_pilot';v2=root/'models/qwen25_nl2vis_v2'
    if not (v1/'adapter_model.safetensors').is_file():raise FileNotFoundError(f'Missing trained adapter: {v1}')
    if (v2/'adapter_model.safetensors').exists():raise FileExistsError(f'V2 adapter already exists: {v2}. Move or rename it to avoid overwriting.')
    tokenizer=AutoTokenizer.from_pretrained(base)
    if not tokenizer.chat_template:
        template=v1/'chat_template.jinja'
        if not template.exists():raise ValueError('Chat template is absent; cannot mask assistant labels safely.')
        tokenizer.chat_template=template.read_text(encoding='utf8')
    model=AutoModelForCausalLM.from_pretrained(base,torch_dtype=torch.bfloat16,attn_implementation='eager',device_map={'':0})
    model.config.use_cache=False
    model=PeftModel.from_pretrained(model,str(v1),is_trainable=True)
    model.gradient_checkpointing_enable(gradient_checkpointing_kwargs={'use_reentrant':False})
    model.enable_input_require_grads()
    model.print_trainable_parameters()
    train=ChatData(read_rows(root/'data/finetuning/train_v2.jsonl'),tokenizer,args.max_length)
    valid=ChatData(read_rows(root/'data/finetuning/validation_v2.jsonl'),tokenizer,args.max_length)
    collator=Collator(tokenizer.pad_token_id or tokenizer.eos_token_id)
    # Catch batching errors before launching the expensive training loop.
    for sample_batch in ([train[0]], [train[0], train[1]]):
        batch=collator(sample_batch)
        assert batch['input_ids'].shape==batch['attention_mask'].shape==batch['labels'].shape
        assert batch['input_ids'].shape[0]==len(sample_batch)
    print('Batching preflight: passed (batch sizes 1 and 2)')
    args_training=TrainingArguments(
       output_dir=str(root/'models/v2_training_checkpoints'),
       per_device_train_batch_size=1,per_device_eval_batch_size=1,
       gradient_accumulation_steps=8,num_train_epochs=args.epochs,max_steps=args.max_steps,
       learning_rate=6e-5,lr_scheduler_type='cosine',warmup_ratio=.05,
       weight_decay=0.0,optim='adamw_torch',bf16=True,fp16=False,
       gradient_checkpointing=False,eval_strategy='epoch',save_strategy='epoch',
       logging_steps=10,save_total_limit=1,report_to='none',dataloader_num_workers=0,
       remove_unused_columns=False,seed=42,
    )
    trainer=Trainer(model=model,args=args_training,train_dataset=train,eval_dataset=valid,data_collator=collator)
    trainer.train()
    metrics=trainer.evaluate()
    v2.mkdir(parents=True,exist_ok=True)
    model.save_pretrained(v2,safe_serialization=True)
    tokenizer.save_pretrained(v2)
    (v2/'training_metrics.json').write_text(json.dumps(metrics,indent=2),encoding='utf8')
    print(f'V2 adapter saved: {v2}')
if __name__=='__main__':main()
