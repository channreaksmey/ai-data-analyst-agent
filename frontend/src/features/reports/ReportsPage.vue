<script setup lang="ts">
import { Download, Trash2 } from 'lucide-vue-next'
import ChartRenderer from '@/features/visualizations/ChartRenderer.vue'
import { useReportStore } from './store'

const reportStore = useReportStore()

function downloadMarkdown() {
  const markdown = reportStore.exportMarkdown()
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${(reportStore.reportTitle || 'analysis-report').toLowerCase().replace(/\s+/g, '-')}.md`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="h-full overflow-y-auto p-6">
    <div class="mx-auto max-w-4xl space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <input
          v-model="reportStore.reportTitle"
          type="text"
          aria-label="Report title"
          class="bg-transparent text-[20px] font-semibold text-ink focus:outline-none"
        />

        <div v-if="reportStore.count > 0" class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex h-8 cursor-pointer items-center rounded-lg border border-border bg-surface px-3 text-[12.5px] font-medium text-muted transition-colors hover:bg-canvas hover:text-ink"
            @click="reportStore.clearAll()"
          >
            Clear all
          </button>
          <button
            type="button"
            class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-[12.5px] font-medium text-surface transition-colors hover:bg-primary-hover"
            @click="downloadMarkdown"
          >
            <Download class="size-3.5" />
            <span>Export Markdown</span>
          </button>
        </div>
      </div>

      <div
        v-if="reportStore.count === 0"
        class="rounded-xl border border-dashed border-border bg-surface py-16 text-center text-[13px] text-muted"
      >
        Pin insights or charts from Workspace to build a report.
      </div>

      <div v-else class="space-y-5">
        <article
          v-for="item in reportStore.insights"
          :key="item.id"
          class="rounded-xl border border-border bg-surface p-5"
        >
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 class="text-[15px] font-semibold text-ink">{{ item.title }}</h2>
              <p class="mt-0.5 text-[12px] text-muted">{{ item.datasetName }}</p>
            </div>
            <button
              type="button"
              aria-label="Remove from report"
              class="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
              @click="reportStore.removeInsight(item.id)"
            >
              <Trash2 class="size-3.5" />
            </button>
          </div>

          <p class="mt-3 text-[13.5px] leading-relaxed text-ink">{{ item.summary }}</p>

          <div v-if="item.metrics.length > 0" class="mt-3 flex flex-wrap gap-2">
            <div
              v-for="metric in item.metrics"
              :key="metric.label"
              class="rounded-lg border border-border bg-canvas px-2.5 py-1 text-[12px]"
            >
              <span class="text-muted">{{ metric.label }}</span>
              <span class="ml-1.5 font-semibold text-ink tabular-nums">{{ metric.value }}</span>
            </div>
          </div>

          <div class="mt-4">
            <ChartRenderer :spec="item.chart" height="260px" />
          </div>
        </article>
      </div>
    </div>
  </div>
</template>
