<script setup lang="ts">
import { computed, ref } from 'vue'
import { BarChart3, BookmarkPlus, LayoutGrid, Pin, Search, Table2 } from 'lucide-vue-next'
import ChartCard from '@/features/visualizations/ChartCard.vue'
import type { ChartType } from '@/features/visualizations/types'
import { useAnalystStore } from '../store'
import { useDatasetStore } from '@/features/datasets/store'
import { useReportStore } from '@/features/reports/store'

const analystStore = useAnalystStore()
const datasetStore = useDatasetStore()
const reportStore = useReportStore()

const searchQuery = ref('')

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
    <div class="flex h-12 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
      <div class="flex items-center gap-1">
        <button
          type="button"
          :class="[
            'flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium transition-colors',
            analystStore.inspectorTab === 'charts'
              ? 'bg-primary-soft text-primary'
              : 'text-muted hover:bg-canvas hover:text-ink',
          ]"
          @click="analystStore.inspectorTab = 'charts'"
        >
          <BarChart3 class="size-3.5" />
          <span>Charts</span>
        </button>

        <button
          type="button"
          :class="[
            'flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium transition-colors',
            analystStore.inspectorTab === 'data'
              ? 'bg-primary-soft text-primary'
              : 'text-muted hover:bg-canvas hover:text-ink',
          ]"
          @click="analystStore.inspectorTab = 'data'"
        >
          <Table2 class="size-3.5" />
          <span>Data</span>
        </button>
      </div>

      <div
        v-if="analystStore.inspectorTab === 'charts' && analystStore.activeResult && datasetStore.activeDataset"
        class="flex items-center gap-1.5"
      >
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
              ? 'border-border bg-canvas text-muted cursor-default'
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
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto p-5">
      <template v-if="analystStore.inspectorTab === 'charts'">
        <ChartCard
          v-if="analystStore.activeResult"
          :spec="analystStore.activeResult.chart"
          height="380px"
          @change-type="analystStore.setActiveChartType"
        />

        <div
          v-else-if="datasetStore.activeDataset && datasetStore.activeDataset.overviewCharts.length > 0"
          class="grid grid-cols-1 gap-4 xl:grid-cols-2"
        >
          <ChartCard
            v-for="chart in datasetStore.activeDataset.overviewCharts"
            :key="chart.id"
            :spec="chart"
            height="250px"
            show-pin
            :pinned="reportStore.isPinned(chart.id)"
            :removable="datasetStore.activeDataset.overviewCharts.length > 1"
            @change-type="(type) => updateOverviewChartType(chart.id, type)"
            @toggle-pin="reportStore.togglePinChart(chart, datasetStore.activeDataset.name)"
            @remove="datasetStore.removeChartFromDataset(datasetStore.activeDataset.id, chart.id)"
          />
        </div>

        <div
          v-else
          class="rounded-xl border border-dashed border-border bg-surface py-16 text-center text-[13px] text-muted"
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

        <div class="overflow-x-auto rounded-xl border border-border bg-surface">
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
