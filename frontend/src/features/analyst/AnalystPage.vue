<script setup lang="ts">
import { FileSpreadsheet } from 'lucide-vue-next'
import FileDropzone from '@/components/ui/FileDropzone.vue'
import ChatPane from './components/ChatPane.vue'
import InspectorPane from './components/InspectorPane.vue'
import { useDatasetStore } from '@/features/datasets/store'
import { useAnalystStore } from './store'

const datasetStore = useDatasetStore()
const analystStore = useAnalystStore()

async function handleUpload(file: File) {
  const uploaded = await datasetStore.uploadFile(file)
  if (uploaded) {
    analystStore.startNewSession(uploaded.id)
  }
}
</script>

<template>
  <div v-if="!datasetStore.activeDataset" class="flex h-full items-center justify-center overflow-y-auto p-6">
    <div class="w-full max-w-lg space-y-5">
      <FileDropzone @file-selected="handleUpload" />

      <div v-if="datasetStore.items.length > 0" class="space-y-2">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-muted">Existing datasets</p>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            v-for="ds in datasetStore.items"
            :key="ds.id"
            type="button"
            class="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-left transition-colors hover:border-primary/50"
            @click="analystStore.startNewSession(ds.id)"
          >
            <FileSpreadsheet class="size-4 shrink-0 text-primary" />
            <div class="min-w-0">
              <p class="truncate text-[13px] font-medium text-ink">{{ ds.name }}</p>
              <p class="text-[11px] text-muted tabular-nums">{{ ds.rowCount.toLocaleString() }} rows</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>

  <div v-else class="grid h-full grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
    <div class="min-h-[420px] lg:col-span-5 lg:min-h-0">
      <ChatPane />
    </div>
    <div class="min-h-[460px] lg:col-span-7 lg:min-h-0">
      <InspectorPane />
    </div>
  </div>
</template>
