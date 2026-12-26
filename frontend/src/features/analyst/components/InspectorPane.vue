<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { BookmarkPlus, LayoutGrid, Maximize2, Minimize2, Pin, Search } from 'lucide-vue-next'
import ChartCard from '@/features/visualizations/ChartCard.vue'
import type { ChartType } from '@/features/visualizations/types'
import { useAnalystStore } from '../store'
import { useDatasetStore } from '@/features/datasets/store'
import { useReportStore } from '@/features/reports/store'

const props = defineProps<{
  isExpanded?: boolean
}>()

const emit = defineEmits<{
  toggleExpand: []
}>()

const analystStore = useAnalystStore()
const datasetStore = useDatasetStore()
const reportStore = useReportStore()

const searchQuery = ref('')
const wideChartIds = ref<Record<string, boolean>>({})
const chartScrollArea = ref<HTMLDivElement | null>(null)

watch(
  () => analystStore.highlightedChartId,
  async (chartId) => {
    if (!chartId) return
    await nextTick()
    const target = chartScrollArea.value?.querySelector(`[data-chart-id="${chartId}"]`)
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  },
)

function isChartWide(chartId: string, index: number): boolean {
  if (chartId in wideChartIds.value) {
    return wideChartIds.value[chartId]
  }
  return index === 0
}

function toggleChartWide(chartId: string, index: number) {
  wideChartIds.value[chartId] = !isChartWide(chartId, index)
}

function updateOverviewChartType(chartId: string, type: ChartType) {
  const chart = datasetStore.activeDataset?.overviewCharts.find((c) => c.id === chartId)
  if (chart) {
    chart.type = type
  }
}

function saveActiveChartToGrid() {
  if (!datasetStore.activeDataset || !analystStore.activeResult) return
  datasetStore.addChartToDataset(datasetStore.activeDataset.id, analystStore.activeResult.chart)
}

const isActiveChartSaved = computed(() => {
  if (!datasetStore.activeDataset || !analystStore.activeResult) return false
  return datasetStore.activeDataset.overviewCharts.some(
    (c) => c.id === analystStore.activeResult?.chart.id,
  )
})

const filteredPreviewRows = computed(() => {
  const dataset = datasetStore.activeDataset
  if (!dataset) return []
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return dataset.previewRows
  return dataset.previewRows.filter((row) =>
    Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(query)),
  )
})

const columnKindClass: Record<string, string> = {
  quantitative: 'bg-primary-soft text-primary',
  qualitative: 'bg-canvas text-ink',
  temporal: 'bg-success/10 text-success',
}
</script>

<template>
  <section class="flex h-full flex-col bg-canvas">
    <div class="flex h-12 shrink-0 items-center justify-between border-b border-border bg-canvas px-6">
      <div class="flex h-full items-center gap-6">
        <button
          type="button"
          :class="[
            'relative flex h-full cursor-pointer items-center text-[13.5px] transition-colors',
            analystStore.inspectorTab === 'charts'
              ? 'font-semibold text-primary'
              : 'font-medium text-muted hover:text-ink',
          ]"
          @click="analystStore.inspectorTab = 'charts'"
        >
          <span>Charts</span>
          <span
            v-if="analystStore.inspectorTab === 'charts'"
            class="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-full bg-primary"
          />
        </button>

        <button
          type="button"
          :class="[
            'relative flex h-full cursor-pointer items-center text-[13.5px] transition-colors',
            analystStore.inspectorTab === 'data'
              ? 'font-semibold text-primary'
              : 'font-medium text-muted hover:text-ink',
          ]"
          @click="analystStore.inspectorTab = 'data'"
        >
          <span>Data</span>
          <span
            v-if="analystStore.inspectorTab === 'data'"
            class="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-full bg-primary"
          />
        </button>
      </div>

      <div class="flex items-center gap-1.5">
        <template v-if="analystStore.inspectorTab === 'charts' && analystStore.activeResult && datasetStore.activeDataset">
          <button
            type="button"
            class="flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-[12px] font-medium text-ink transition-colors hover:bg-canvas"
            @click="analystStore.selectResult(null)"
          >
            <LayoutGrid class="size-3.5" />
            <span>All charts</span>
          </button>

          <button
            type="button"
            :disabled="isActiveChartSaved"
            :class="[
              'flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[12px] font-medium transition-colors',
              isActiveChartSaved
                ? 'cursor-default border-border bg-canvas text-muted'
                : 'border-border bg-surface text-ink hover:bg-canvas',
            ]"
            @click="saveActiveChartToGrid"
          >
            <BookmarkPlus class="size-3.5" />
            <span>{{ isActiveChartSaved ? 'Saved' : 'Save' }}</span>
          </button>

          <button
            type="button"
            :class="[
              'flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-[12px] font-medium transition-colors',
              reportStore.isPinned(analystStore.activeResult.id)
                ? 'border-primary/40 bg-primary-soft text-primary'
                : 'border-border bg-surface text-ink hover:bg-canvas',
            ]"
            @click="reportStore.togglePin(analystStore.activeResult, datasetStore.activeDataset.name)"
          >
            <Pin class="size-3.5" />
            <span>{{ reportStore.isPinned(analystStore.activeResult.id) ? 'Pinned' : 'Pin' }}</span>
          </button>
        </template>

        <button
          type="button"
          :title="props.isExpanded ? 'Restore split view' : 'Expand full width'"
          :aria-label="props.isExpanded ? 'Restore split view' : 'Expand full width'"
          class="hidden size-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-canvas hover:text-ink lg:flex"
          @click="emit('toggleExpand')"
        >
          <Minimize2 v-if="props.isExpanded" class="size-3.5" />
          <Maximize2 v-else class="size-3.5" />
        </button>
      </div>
    </div>

    <div ref="chartScrollArea" class="min-h-0 flex-1 overflow-y-auto p-6">
      <template v-if="analystStore.inspectorTab === 'charts'">
        <ChartCard
          v-if="analystStore.activeResult && datasetStore.activeDataset"
          :spec="analystStore.activeResult.chart"
          height="380px"
          show-pin
          :pinned="reportStore.isPinned(analystStore.activeResult.id)"
          @change-type="analystStore.setActiveChartType"
          @toggle-pin="reportStore.togglePin(analystStore.activeResult, datasetStore.activeDataset.name)"
        />

        <div
          v-else-if="datasetStore.activeDataset && datasetStore.activeDataset.overviewCharts.length > 0"
          class="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          <ChartCard
            v-for="(chart, idx) in datasetStore.activeDataset.overviewCharts"
            :key="chart.id"
            :data-chart-id="chart.id"
            :spec="chart"
            :height="isChartWide(chart.id, idx) ? '270px' : '225px'"
            :class="isChartWide(chart.id, idx) ? 'md:col-span-2' : ''"
            show-pin
            can-resize-width
            :is-wide="isChartWide(chart.id, idx)"
            :pinned="reportStore.isPinned(chart.id)"
            :highlighted="analystStore.highlightedChartId === chart.id"
            :removable="datasetStore.activeDataset.overviewCharts.length > 1"
            @change-type="(type) => updateOverviewChartType(chart.id, type)"
            @toggle-pin="reportStore.togglePinChart(chart, datasetStore.activeDataset.name)"
            @toggle-wide="toggleChartWide(chart.id, idx)"
            @remove="datasetStore.removeChartFromDataset(datasetStore.activeDataset.id, chart.id)"
          />
        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-border bg-surface py-16 text-center text-[13px] text-muted"
        >
          Ask a question in chat to generate a chart.
        </div>
      </template>

      <div v-else-if="analystStore.inspectorTab === 'data' && datasetStore.activeDataset" class="space-y-4">
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="rounded-xl border border-border bg-surface px-3.5 py-3">
            <p class="text-[11px] text-muted">Rows</p>
            <p class="mt-1 text-[18px] font-semibold text-ink tabular-nums">
              {{ datasetStore.activeDataset.rowCount.toLocaleString() }}
            </p>
          </div>
          <div class="rounded-xl border border-border bg-surface px-3.5 py-3">
            <p class="text-[11px] text-muted">Columns</p>
            <p class="mt-1 text-[18px] font-semibold text-ink tabular-nums">
              {{ datasetStore.activeDataset.columnCount }}
            </p>
          </div>
          <div class="rounded-xl border border-border bg-surface px-3.5 py-3">
            <p class="text-[11px] text-muted">Missing</p>
            <p class="mt-1 text-[18px] font-semibold text-ink tabular-nums">
              {{ datasetStore.activeDataset.missingCells }}
            </p>
          </div>
          <div class="rounded-xl border border-border bg-surface px-3.5 py-3">
            <p class="text-[11px] text-muted">Duplicates</p>
            <p class="mt-1 text-[18px] font-semibold text-ink tabular-nums">
              {{ datasetStore.activeDataset.duplicateRows }}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="col in datasetStore.activeDataset.columns"
              :key="col.name"
              class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-[12px]"
            >
              <span class="font-medium text-ink">{{ col.name }}</span>
              <span
                :class="[
                  'rounded px-1.5 py-0.5 text-[10px] font-medium',
                  columnKindClass[col.kind],
                ]"
              >
                {{ col.kind }}
              </span>
            </span>
          </div>

          <div class="relative w-full sm:w-56">
            <Search class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted" />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Filter rows..."
              class="h-8 w-full rounded-lg border border-border bg-surface pr-3 pl-8 text-[12.5px] text-ink placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div class="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table class="w-full text-left text-[12.5px]">
            <thead class="border-b border-border bg-canvas/70 text-muted">
              <tr>
                <th
                  v-for="col in datasetStore.activeDataset.columns"
                  :key="col.name"
                  class="px-3.5 py-2.5 font-medium whitespace-nowrap"
                >
                  {{ col.name }}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/70">
              <tr v-if="filteredPreviewRows.length === 0">
                <td
                  :colspan="datasetStore.activeDataset.columns.length"
                  class="px-3.5 py-8 text-center text-muted"
                >
                  No matching rows
                </td>
              </tr>
              <tr
                v-for="(row, idx) in filteredPreviewRows"
                :key="idx"
                class="hover:bg-canvas/40"
              >
                <td
                  v-for="col in datasetStore.activeDataset.columns"
                  :key="col.name"
                  class="px-3.5 py-2 whitespace-nowrap text-ink tabular-nums"
                >
                  {{ row[col.name] ?? '—' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>
