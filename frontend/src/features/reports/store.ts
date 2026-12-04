import { computed, ref, toRaw, watch } from 'vue'
import { defineStore } from 'pinia'
import type { PinnedInsight } from './types'
import type { AnalysisResult } from '@/features/analyst/types'
import type { ChartSpec } from '@/features/visualizations/types'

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
    exportMarkdown,
  }
})
