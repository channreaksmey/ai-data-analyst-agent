# Qwen2.5-1.5B NL-to-Visualization Fine-Tuning

**Owner:** LLM fine-tuning contributor  
**Role:** Turn a natural-language data question and CSV/Excel column schema into a structured **JSON chart plan**. Numeric calculations and rendering belong to the backend, not the LLM.

## Model versions

| | V1 (pilot) | V2 (selected) |
|---|---|---|
| Base | `Qwen/Qwen2.5-1.5B-Instruct` | Same base |
| Method | Unsloth 4-bit QLoRA | Continued training of the V1 LoRA adapter using PEFT / Hugging Face Trainer in BF16 |
| Training examples | 84 | 516 = 84 reused V1 examples + 432 newly generated synthetic examples |
| Validation examples | 14 | 98 |
| Full-plan exact match on 24 evaluation cases | 16.7% (4/24) | **70.8% (17/24)** |
| Chart-type match on 24 cases | 79.2% | **87.5%** |

These are *pilot benchmark* results, not performance guarantees on arbitrary datasets. The 24 evaluation cases were kept separate from training; V1 evaluation predictions were reused for comparison.

## Folder guide

- `data/finetuning/`: V1/V2 training and validation messages, including the system prompt in the first `train_v2.jsonl` row.
- `data/evaluation/`: 24-case evaluation questions and comparison summary.
- `notebooks/V1_Pilot/`: original data preparation and V1 experiment.
- `notebooks/V2_Improved/`: V2 run/evaluation notebook entrypoints.
- `scripts/build_v2_data.py`: creates V2 training examples; **do not regenerate casually** if you need to reproduce the saved run.
- `scripts/train_v2.py`: continues V1 adapter training and saves V2 weights.
- `scripts/evaluate_v2.py`: tests V2 and compares it with saved V1 predictions.
- `nl2vis/model.py` and `nl2vis/planner.py`: load/predict and validate model output.

## Download the adapter

**V2 adapter location:** ADD_GOOGLE_DRIVE_OR_HUGGING_FACE_URL_HERE

Download the *whole* adapter directory (including `adapter_model.safetensors` and `adapter_config.json`) and place it at:

```text
model-finetuning/models/qwen25_nl2vis_v2/
```

This adapter is **not** the full pretrained Qwen model. The base model must also be available locally or downloaded from Hugging Face at inference time.

## Run a V2 prediction (NVIDIA CUDA GPU)

Install the Python dependencies used by the model (`torch` with CUDA, `transformers==4.46.3`, `peft==0.14.0`, `accelerate==1.1.1`). From the `model-finetuning` directory, run this example:

```python
import json
from pathlib import Path
from nl2vis.model import load_model, predict

root = Path.cwd()  # Run from model-finetuning/
with (root / "data/finetuning/train_v2.jsonl").open(encoding="utf-8") as f:
    system_prompt = json.loads(next(f))["messages"][0]["content"]

model, tokenizer = load_model(root, version="v2")
columns = [
    {"name": "sales_region", "type": "qualitative"},
    {"name": "order_total_usd", "type": "quantitative"},
]
plan, raw_text = predict(
    model, tokenizer, columns,
    "Show total sales by region", system_prompt
)
print(json.dumps(plan, ensure_ascii=False, indent=2))
```

**Expected intent:** bar chart, `sales_region` x-axis, `order_total_usd` y-axis, `sum` aggregation. The exact response can vary. Always validate the generated plan and execute calculations deterministically; never execute generated Python or SQL directly.

## Reproducibility and ownership boundaries

- The **V2 adapter alone is enough for V2 inference** together with the base model and prompt. Reproducing V2 *training* from the supplied `train_v2.py` also requires the original V1 adapter in `models/qwen25_nl2vis_qlora_pilot/`.
- Do not commit `.venv`, downloaded base model weights, checkpoints, credentials or private datasets.
- This contribution provides the model and NL-to-chart planner. The team's backend owns dataset upload, numeric execution and APIs; the frontend owns display and interaction; the deployment owner handles Docker.
