<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Check, ChevronDown, Download, FileSpreadsheet, Menu, Upload } from 'lucide-vue-next'
import { useDatasetStore } from '@/features/datasets/store'
import { useAnalystStore } from '@/features/analyst/store'
import { useReportStore } from '@/features/reports/store'

const emit = defineEmits<{
  toggleSidebar: []
}>()

const router = useRouter()
const datasetStore = useDatasetStore()
const analystStore = useAnalystStore()
const reportStore = useReportStore()

const isMenuOpen = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

function selectDataset(datasetId: string) {
  isMenuOpen.value = false
  if (datasetStore.activeDatasetId !== datasetId) {
    analystStore.startNewSession(datasetId)
  }
  router.push('/')
}

function triggerUpload() {
  isMenuOpen.value = false
  fileInput.value?.click()
}

function handleExportReport() {
  if (reportStore.count === 0 && datasetStore.activeDataset) {
    reportStore.generateFromDataset(datasetStore.activeDataset)
  }
  router.push('/reports')
}

async function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  try {
    const uploaded = await datasetStore.uploadFile(file)
    if (uploaded) {
      analystStore.startNewSession(uploaded.id)
      router.push('/')
    }
  } finally {
    target.value = ''
  }
}
</script>

<template>
  <header class="grid h-[60px] shrink-0 grid-cols-3 items-center border-b border-border bg-surface px-4 sm:px-6">
    <div class="flex items-center gap-2.5">
      <button
        type="button"
        aria-label="Toggle sidebar"
        class="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border text-ink hover:bg-canvas md:hidden"
        @click="emit('toggleSidebar')"
      >
        <Menu class="size-4" />
      </button>

      <RouterLink
        to="/"
        class="truncate text-[17px] font-bold tracking-tight text-ink"
      >
        AI Data Analyst
      </RouterLink>
    </div>

    <div class="flex justify-center">
      <div class="relative">
        <button
          type="button"
          class="flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-border bg-canvas/70 px-3.5 text-[13px] transition-colors hover:bg-canvas"
          @click="isMenuOpen = !isMenuOpen"
        >
          <FileSpreadsheet class="size-4 shrink-0 text-primary" />
          <span v-if="datasetStore.activeDataset" class="max-w-[140px] truncate font-semibold text-ink sm:max-w-[180px]">
            {{ datasetStore.activeDataset.name }}
          </span>
          <span v-else class="font-medium text-muted">Select dataset</span>
          <span
            v-if="datasetStore.activeDataset"
            class="hidden text-[12px] text-muted tabular-nums md:inline"
          >
            {{ datasetStore.activeDataset.rowCount.toLocaleString() }} rows
          </span>
          <ChevronDown class="size-3.5 text-muted" />
        </button>

        <div
          v-if="isMenuOpen"
          class="fixed inset-0 z-20"
          @click="isMenuOpen = false"
        />

        <div
          v-if="isMenuOpen"
          class="absolute top-11 left-1/2 z-30 w-72 -translate-x-1/2 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
        >
          <p class="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Datasets
          </p>

          <div v-if="datasetStore.items.length === 0" class="px-2.5 py-3 text-[12px] text-muted">
            No datasets yet
          </div>

          <div v-else class="max-h-60 space-y-0.5 overflow-y-auto">
            <button
              v-for="dataset in datasetStore.items"
              :key="dataset.id"
              type="button"
              class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors hover:bg-canvas"
              @click="selectDataset(dataset.id)"
            >
              <div class="min-w-0">
                <p class="truncate font-medium text-ink">{{ dataset.name }}</p>
                <p class="text-[11px] text-muted tabular-nums">
                  {{ dataset.rowCount.toLocaleString() }} rows · {{ dataset.columnCount }} cols
                </p>
              </div>
              <Check
                v-if="dataset.id === datasetStore.activeDatasetId"
                class="size-4 shrink-0 text-primary"
              />
            </button>
          </div>

          <div class="mt-1.5 border-t border-border pt-1.5">
            <button
              type="button"
              class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-primary transition-colors hover:bg-primary-soft"
              @click="triggerUpload"
            >
              <Upload class="size-4" />
              <span>Upload CSV</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="flex justify-end">
      <button
        type="button"
        class="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-primary/40 bg-surface px-3.5 text-[13px] font-semibold text-primary transition-all duration-150 hover:bg-primary-soft active:scale-[0.98]"
        @click="handleExportReport"
      >
        <Download class="size-4" />
        <span class="hidden sm:inline">Export report</span>
      </button>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept=".csv,.xlsx,.xls"
      class="hidden"
      @change="handleFileChange"
    />
  </header>
</template>
