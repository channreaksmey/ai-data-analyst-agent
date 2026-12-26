<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { FileSpreadsheet } from 'lucide-vue-next'
import FileDropzone from '@/components/ui/FileDropzone.vue'
import ChatPane from './components/ChatPane.vue'
import InspectorPane from './components/InspectorPane.vue'
import { useDatasetStore } from '@/features/datasets/store'
import { useAnalystStore } from './store'

const datasetStore = useDatasetStore()
const analystStore = useAnalystStore()

const splitContainer = ref<HTMLDivElement | null>(null)
const chatWidthPct = ref(34)
const isDragging = ref(false)
const isInspectorExpanded = ref(false)

async function handleUpload(file: File) {
  const uploaded = await datasetStore.uploadFile(file)
  if (uploaded) {
    analystStore.startNewSession(uploaded.id)
  }
}

function startResize(event: MouseEvent) {
  event.preventDefault()
  isDragging.value = true
  window.addEventListener('mousemove', handleResize)
  window.addEventListener('mouseup', stopResize)
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
}

function handleResize(event: MouseEvent) {
  if (!isDragging.value || !splitContainer.value) return
  const rect = splitContainer.value.getBoundingClientRect()
  const rawPct = ((event.clientX - rect.left) / rect.width) * 100
  chatWidthPct.value = Math.min(55, Math.max(22, rawPct))
}

function stopResize() {
  isDragging.value = false
  window.removeEventListener('mousemove', handleResize)
  window.removeEventListener('mouseup', stopResize)
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
}

function resetWidth() {
  chatWidthPct.value = 34
}

onBeforeUnmount(stopResize)
</script>

<template>
  <div v-if="!datasetStore.activeDataset" class="flex h-full items-center justify-center overflow-y-auto p-6">
    <div class="w-full max-w-lg space-y-5">
      <FileDropzone :loading="datasetStore.isUploading" @file-selected="handleUpload" />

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

  <div
    v-else
    ref="splitContainer"
    class="flex h-full flex-col overflow-y-auto lg:flex-row lg:overflow-hidden"
  >
    <div
      v-show="!isInspectorExpanded"
      class="min-h-[420px] shrink-0 lg:min-h-0"
      :style="{ '--chat-width': `${chatWidthPct}%` }"
      :class="'lg:w-[var(--chat-width)]'"
    >
      <ChatPane />
    </div>

    <div
      v-show="!isInspectorExpanded"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize panels"
      title="Drag to resize · Double-click to reset"
      class="group relative hidden w-1.5 shrink-0 cursor-col-resize bg-transparent transition-colors lg:block"
      @mousedown="startResize"
      @dblclick="resetWidth"
    >
      <div
        :class="[
          'mx-auto h-full w-px transition-all',
          isDragging ? 'w-[3px] bg-primary' : 'bg-border group-hover:w-[3px] group-hover:bg-primary/70',
        ]"
      />
    </div>

    <div class="min-h-[460px] min-w-0 flex-1 lg:min-h-0">
      <InspectorPane
        :is-expanded="isInspectorExpanded"
        @toggle-expand="isInspectorExpanded = !isInspectorExpanded"
      />
    </div>
  </div>
</template>
