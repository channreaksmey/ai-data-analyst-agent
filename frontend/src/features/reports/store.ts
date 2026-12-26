import { computed, ref, toRaw, watch } from 'vue'
import { defineStore } from 'pinia'
import type { PinnedInsight } from './types'
import type { AnalysisResult } from '@/features/analyst/types'
import type { ChartSpec } from '@/features/visualizations/types'
import type { Dataset } from '@/features/datasets/types'

const STORAGE_KEY = 'ai-analyst:reports:v1'

function clonePlain<T>(value: T): T {
  return JSON.parse(JSON.stringify(toRaw(value))) as T
}

function loadSaved(): { title: string; insights: PinnedInsight[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { title: 'Analysis Report', insights: [] }
    const parsed = JSON.parse(raw) as { title?: string; insights?: PinnedInsight[] }
    return {
      title: parsed.title || 'Analysis Report',
      insights: Array.isArray(parsed.insights) ? parsed.insights : [],
    }
  } catch {
    return { title: 'Analysis Report', insights: [] }
  }
}

export const useReportStore = defineStore('reports', () => {
  const saved = loadSaved()
  const reportTitle = ref(saved.title)
  const insights = ref<PinnedInsight[]>(saved.insights)

  const count = computed(() => insights.value.length)

  watch(
    [reportTitle, insights],
    () => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ title: reportTitle.value, insights: insights.value }),
        )
      } catch {
        // Ignore storage quota errors
      }
    },
    { deep: true },
  )

  function isPinned(id: string): boolean {
    return insights.value.some((item) => item.id === id)
  }

  function togglePin(result: AnalysisResult, datasetName: string) {
    if (isPinned(result.id)) {
      insights.value = insights.value.filter((item) => item.id !== result.id)
      return
    }

    insights.value.unshift({
      id: result.id,
      title: result.chart.title,
      datasetName,
      summary: result.summary,
      metrics: clonePlain(result.metrics),
      chart: clonePlain(result.chart),
      pinnedAt: new Date().toISOString(),
    })
  }

  function togglePinChart(chart: ChartSpec, datasetName: string) {
    if (isPinned(chart.id)) {
      insights.value = insights.value.filter((item) => item.id !== chart.id)
      return
    }

    insights.value.unshift({
      id: chart.id,
      title: chart.title,
      datasetName,
      summary: `${chart.title} (${chart.data.length} data points).`,
      metrics: [],
      chart: clonePlain(chart),
      pinnedAt: new Date().toISOString(),
    })
  }

  function removeInsight(id: string) {
    insights.value = insights.value.filter((item) => item.id !== id)
  }

  function clearAll() {
    insights.value = []
  }

  function generateFromDataset(dataset: Dataset) {
    const completeness = (
      (1 - dataset.missingCells / Math.max(1, dataset.rowCount * dataset.columnCount)) *
      100
    ).toFixed(1)

    reportTitle.value = `${dataset.name.replace(/\.(csv|xlsx|xls)$/i, '')} Report`

    const generated: PinnedInsight[] = [
      {
        id: crypto.randomUUID(),
        title: 'Dataset Health & Profile',
        datasetName: dataset.name,
        summary: `${dataset.name} contains ${dataset.rowCount.toLocaleString()} rows and ${dataset.columnCount} columns with ${completeness}% completeness.`,
        metrics: [
          { label: 'Rows', value: dataset.rowCount.toLocaleString() },
          { label: 'Columns', value: String(dataset.columnCount) },
          { label: 'Completeness', value: `${completeness}%` },
          { label: 'Duplicates', value: String(dataset.duplicateRows) },
        ],
        chart: {
          id: crypto.randomUUID(),
          title: 'Missing Values by Column',
          type: 'horizontal_bar',
          allowedTypes: ['horizontal_bar', 'bar'],
          xField: 'column',
          yField: 'missing',
          data: dataset.columns.map((c) => ({ column: c.name, missing: c.missingCount })),
        },
        pinnedAt: new Date().toISOString(),
      },
      ...dataset.overviewCharts.map((chart) => ({
        id: crypto.randomUUID(),
        title: chart.title,
        datasetName: dataset.name,
        summary: `${chart.title} across ${chart.data.length} ${chart.xField} entries.`,
        metrics: [],
        chart: clonePlain(chart),
        pinnedAt: new Date().toISOString(),
      })),
    ]

    insights.value = generated
  }

  function exportMarkdown(): string {
    const lines = [`# ${reportTitle.value || 'Analysis Report'}`, '']
    for (const item of insights.value) {
      lines.push(`## ${item.title}`)
      lines.push(`Dataset: \`${item.datasetName}\``)
      lines.push('')
      lines.push(item.summary)
      lines.push('')
      for (const metric of item.metrics) {
        lines.push(`- **${metric.label}**: ${metric.value}`)
      }
      if (item.metrics.length > 0) lines.push('')
    }
    return lines.join('\n')
  }

  return {
    reportTitle,
    insights,
    count,
    isPinned,
    togglePin,
    togglePinChart,
    removeInsight,
    clearAll,
    generateFromDataset,
    exportMarkdown,
  }
})
