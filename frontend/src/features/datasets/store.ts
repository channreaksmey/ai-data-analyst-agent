import { computed, ref, toRaw, watch } from 'vue'
import { defineStore } from 'pinia'
import type { Dataset } from './types'
import type { ChartSpec } from '@/features/visualizations/types'
import { SAMPLE_DATASETS, parseUploadedFile } from '@/services/mock/sampleDatasets'

const STORAGE_KEY = 'ai-analyst:datasets:v1'

function loadSaved(): { items: Dataset[]; activeId: string | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const defaults = JSON.parse(JSON.stringify(SAMPLE_DATASETS)) as Dataset[]
      return { items: defaults, activeId: defaults[0]?.id ?? null }
    }
    const parsed = JSON.parse(raw) as { items?: Dataset[]; activeId?: string | null }
    const items = Array.isArray(parsed.items) ? parsed.items : []
    const activeId = items.some((d) => d.id === parsed.activeId)
      ? (parsed.activeId ?? null)
      : (items[0]?.id ?? null)
    return { items, activeId }
  } catch {
    const defaults = JSON.parse(JSON.stringify(SAMPLE_DATASETS)) as Dataset[]
    return { items: defaults, activeId: defaults[0]?.id ?? null }
  }
}

export const useDatasetStore = defineStore('datasets', () => {
  const saved = loadSaved()
  const items = ref<Dataset[]>(saved.items)
  const activeDatasetId = ref<string | null>(saved.activeId)
  const uploadError = ref<string | null>(null)

  const activeDataset = computed(
    () => items.value.find((dataset) => dataset.id === activeDatasetId.value) ?? null,
  )

  watch(
    [items, activeDatasetId],
    () => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ items: items.value, activeId: activeDatasetId.value }),
        )
      } catch {
        // Ignore storage quota errors
      }
    },
    { deep: true },
  )

  function getById(id: string): Dataset | undefined {
    return items.value.find((dataset) => dataset.id === id)
  }

  function selectDataset(id: string | null) {
    activeDatasetId.value = id
  }

  function clearUploadError() {
    uploadError.value = null
  }

  async function uploadFile(file: File): Promise<Dataset | null> {
    uploadError.value = null
    try {
      const parsed = await parseUploadedFile(file)
      items.value.unshift(parsed)
      activeDatasetId.value = parsed.id
      return parsed
    } catch (error) {
      uploadError.value = error instanceof Error ? error.message : 'Failed to parse file.'
      return null
    }
  }

  function addChartToDataset(datasetId: string, chart: ChartSpec) {
    const dataset = getById(datasetId)
    if (!dataset) return
    const copy = JSON.parse(JSON.stringify(toRaw(chart))) as ChartSpec
    if (dataset.overviewCharts.some((c) => c.id === copy.id)) return
    dataset.overviewCharts.unshift(copy)
  }

  function removeChartFromDataset(datasetId: string, chartId: string) {
    const dataset = getById(datasetId)
    if (!dataset) return
    dataset.overviewCharts = dataset.overviewCharts.filter((c) => c.id !== chartId)
  }

  function removeDataset(id: string) {
    items.value = items.value.filter((dataset) => dataset.id !== id)
    if (activeDatasetId.value === id) {
      activeDatasetId.value = items.value[0]?.id ?? null
    }
  }

  return {
    items,
    activeDatasetId,
    activeDataset,
    uploadError,
    getById,
    selectDataset,
    clearUploadError,
    uploadFile,
    addChartToDataset,
    removeChartFromDataset,
    removeDataset,
  }
})
