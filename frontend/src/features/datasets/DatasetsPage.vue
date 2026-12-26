<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowRight, FileSpreadsheet, Trash2 } from 'lucide-vue-next'
import FileDropzone from '@/components/ui/FileDropzone.vue'
import { useDatasetStore } from './store'
import { useAnalystStore } from '@/features/analyst/store'
import { formatBytes, formatShortDate } from '@/utils/format'

const router = useRouter()
const datasetStore = useDatasetStore()
const analystStore = useAnalystStore()

async function handleUpload(file: File) {
  const uploaded = await datasetStore.uploadFile(file)
  if (uploaded) {
    analystStore.startNewSession(uploaded.id)
    router.push('/')
  }
}

function openInWorkspace(datasetId: string) {
  analystStore.startNewSession(datasetId)
  router.push('/')
}

function handleDelete(datasetId: string) {
  analystStore.removeSessionsForDataset(datasetId)
  datasetStore.removeDataset(datasetId)
}
</script>

<template>
  <div class="h-full overflow-y-auto p-6">
    <div class="mx-auto max-w-5xl space-y-6">
      <div class="flex items-center justify-between">
        <h1 class="text-[20px] font-semibold text-ink">Datasets</h1>
        <span class="text-[12.5px] text-muted tabular-nums">{{ datasetStore.items.length }} files</span>
      </div>

      <FileDropzone :loading="datasetStore.isUploading" @file-selected="handleUpload" />

      <div
        v-if="datasetStore.items.length === 0"
        class="rounded-xl border border-dashed border-border bg-surface py-14 text-center text-[13px] text-muted"
      >
        No datasets uploaded yet.
      </div>

      <div v-else class="overflow-x-auto rounded-xl border border-border bg-surface">
        <table class="w-full text-left text-[13px]">
          <thead class="border-b border-border bg-canvas/70 text-[12px] text-muted">
            <tr>
              <th class="px-4 py-3 font-medium">Name</th>
              <th class="px-4 py-3 font-medium">Rows</th>
              <th class="px-4 py-3 font-medium">Cols</th>
              <th class="px-4 py-3 font-medium">Missing</th>
              <th class="px-4 py-3 font-medium">Size</th>
              <th class="px-4 py-3 font-medium">Added</th>
              <th class="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border/70">
            <tr
              v-for="ds in datasetStore.items"
              :key="ds.id"
              class="transition-colors hover:bg-canvas/50"
            >
              <td class="px-4 py-3">
                <div class="flex items-center gap-2.5">
                  <FileSpreadsheet class="size-4 shrink-0 text-primary" />
                  <span class="font-medium text-ink">{{ ds.name }}</span>
                  <span
                    v-if="ds.id === datasetStore.activeDatasetId"
                    class="rounded-full bg-primary-soft px-2 py-0.5 text-[10.5px] font-medium text-primary"
                  >
                    Active
                  </span>
                </div>
              </td>
              <td class="px-4 py-3 text-ink tabular-nums">{{ ds.rowCount.toLocaleString() }}</td>
              <td class="px-4 py-3 text-ink tabular-nums">{{ ds.columnCount }}</td>
              <td class="px-4 py-3 text-muted tabular-nums">{{ ds.missingCells }}</td>
              <td class="px-4 py-3 text-muted tabular-nums">{{ formatBytes(ds.sizeBytes) }}</td>
              <td class="px-4 py-3 text-muted tabular-nums">{{ formatShortDate(ds.uploadedAt) }}</td>
              <td class="px-4 py-3">
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg bg-primary-soft px-2.5 text-[12px] font-medium text-primary transition-colors hover:bg-primary hover:text-surface"
                    @click="openInWorkspace(ds.id)"
                  >
                    <span>Analyze</span>
                    <ArrowRight class="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete dataset"
                    class="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
                    @click="handleDelete(ds.id)"
                  >
                    <Trash2 class="size-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
