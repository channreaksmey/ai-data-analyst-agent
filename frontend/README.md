# AI Data Analyst — Frontend

Vue 3 + TypeScript + Tailwind CSS + Apache ECharts frontend for the **AI Data Analyst Agent**.

## Quick Start

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Vite dev server |
| `npm run test` | Run Vitest unit tests |
| `npm run type-check` | Run strict `vue-tsc` type check |
| `npm run build` | Type-check and build production bundle |
| `npm run preview` | Preview production build locally |

### Environment Variables

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_USE_MOCK=true
```

Set `VITE_USE_MOCK=false` once the backend API is ready.

### Docker

```bash
docker build -t ai-data-analyst-frontend ./frontend
docker run -p 3000:80 ai-data-analyst-frontend
```

---

## Project Structure

```text
frontend/
├── Dockerfile               # Multi-stage Node 22 build → Nginx 1.27
├── nginx.conf               # SPA fallback + gzip
├── tests/                   # Vitest unit tests
└── src/
    ├── app/                 # Router, navigation config, AppShellLayout
    ├── assets/              # Tailwind theme tokens (main.css) & logo
    ├── components/
    │   ├── layout/          # Expandable AppSidebar, centered AppTopbar
    │   └── ui/              # FileDropzone
    ├── features/
    │   ├── analyst/         # Resizable split-pane Workspace (ChatPane + InspectorPane + api + store)
    │   ├── datasets/        # Dataset library, upload, api, types & store
    │   ├── visualizations/  # Generic ECharts ChartRenderer, ChartCard, ChartSpec
    │   ├── reports/         # Pinned insights, 1-click report generation, Markdown & PDF export
    │   └── settings/        # Local Ollama model store (used inline in ChatPane)
    ├── services/
    │   ├── http.ts          # Base fetch client (handles 204 & errors)
    │   └── mock/            # Sample datasets, RFC-4180 CSV parser, mock analyst engine
    └── utils/               # Formatting helpers
```

---

## Platform Workflow (Guide for Backend & AI Devs)

```text
Upload CSV/XLSX
  → Auto-Profile (no LLM: schema, health, preview rows, starter prompts, 2–4 overview charts)
  → Chat Q&A (Local LLM plans → Python/DuckDB computes → Verified metrics + ChartSpec)
  → Pin best insights or Generate Report → Export Markdown / PDF
```

### 1. Immediately After Upload
Do **not** return only `{ status: "ok" }`. On upload, run fast deterministic profiling and return:
- Row count, column count, missing cell count, duplicate row count.
- Column profiles with detected kind: `"quantitative" | "qualitative" | "temporal"`.
- First ~10–50 preview rows.
- 3–4 dataset-specific `suggestedPrompts` based on actual column names.
- 2–4 auto-generated `overviewCharts` (`ChartSpec[]`) covering key column combinations.

### 2. Talking to Previously Uploaded Datasets
Users can select an existing dataset from the centered topbar switcher (`AppTopbar.vue`), the **Datasets** page (`Analyze →`), or by reopening a session in the expanded **Sidebar** (`Recent`). Each chat session is bound to one active `datasetId`.

### 3. Deterministic Calculations + Local LLM (Ollama)
- **Never let the LLM guess numeric answers.** The LLM should plan the query and summarize the computed result; Python/DuckDB computes all metrics and chart aggregations.
- Because local Ollama models can take several seconds, prefer streaming status/progress stages (`Planning query` → `Running calculation` → `Writing summary`) if using SSE/WebSockets.

### 4. Dynamic Visualizations (`ChartSpec`)
The frontend uses **one generic ECharts renderer** (`ChartRenderer.vue`) for all datasets. Choose `type` and `allowedTypes` from column types:

| Columns Involved | Default `type` | `allowedTypes` |
| --- | --- | --- |
| Temporal + Quantitative | `line` | `["line", "area", "bar"]` |
| Qualitative + Quantitative | `horizontal_bar` or `bar` | `["horizontal_bar", "bar", "pie"]` *(`pie` only if ≤ 5 categories)* |
| 2 Quantitative | `scatter` | `["scatter"]` |
| 1 Quantitative (distribution) | `histogram` | `["histogram", "bar"]` |
| 1 Qualitative (frequency count) | `horizontal_bar` | `["horizontal_bar", "bar", "pie"]` |

---

## Expected API Contract

### Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/datasets` | List previously uploaded datasets with profiles (called on startup when `VITE_USE_MOCK=false`) |
| `POST` | `/api/datasets/upload` | Upload CSV/XLSX (`multipart/form-data`), return full `Dataset` profile |
| `DELETE` | `/api/datasets/:id` | Delete a dataset (`204 No Content` supported) |
| `POST` | `/api/analysis/query` | Ask a question for `{ datasetId, prompt, model, sessionId? }`, return `AnalysisResult` |
| `GET` | `/api/models` | Return `{ models: string[], connected: boolean }` for the inline chat model picker |

### Key Response Shapes

#### `Dataset` (`POST /api/datasets/upload`)
```json
{
  "id": "ds-sales-2026",
  "name": "sales_2026.csv",
  "fileType": "csv",
  "sizeBytes": 248900,
  "rowCount": 1240,
  "columnCount": 6,
  "missingCells": 8,
  "duplicateRows": 2,
  "uploadedAt": "2026-11-28T09:15:00Z",
  "columns": [
    { "name": "month", "kind": "temporal", "missingCount": 0, "uniqueCount": 6 },
    { "name": "category", "kind": "qualitative", "missingCount": 0, "uniqueCount": 4 },
    { "name": "revenue", "kind": "quantitative", "missingCount": 0, "uniqueCount": 1180 }
  ],
  "previewRows": [{ "month": "2026-01", "category": "Cloud", "revenue": 48200 }],
  "suggestedPrompts": ["What stands out in sales?", "Which region leads?"],
  "overviewCharts": [
    {
      "id": "chart-1",
      "title": "Monthly revenue",
      "type": "line",
      "allowedTypes": ["line", "area", "bar"],
      "xField": "month",
      "yField": "revenue",
      "data": [{ "month": "Jan", "revenue": 118400 }]
    }
  ]
}
```

#### `AnalysisResult` (`POST /api/analysis/query`)
```json
{
  "id": "res-101",
  "summary": "Cloud leads total revenue at $412.6k (44% share).",
  "metrics": [
    { "label": "Top Category", "value": "Cloud" },
    { "label": "Total Revenue", "value": "$939.8k" }
  ],
  "chart": {
    "id": "chart-101",
    "title": "Revenue by category",
    "type": "horizontal_bar",
    "allowedTypes": ["horizontal_bar", "bar", "pie"],
    "xField": "category",
    "yField": "revenue",
    "data": [
      { "category": "Cloud", "revenue": 412600 },
      { "category": "Analytics", "revenue": 238400 }
    ]
  }
}
```

Exact TypeScript definitions live in:
- `src/features/datasets/types.ts`
- `src/features/analyst/types.ts`
- `src/features/visualizations/types.ts`
