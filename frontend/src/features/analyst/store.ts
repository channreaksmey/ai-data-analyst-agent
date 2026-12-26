import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type { AnalysisResult, AnalysisSession } from './types'
import type { ChartType } from '@/features/visualizations/types'
import { useDatasetStore } from '@/features/datasets/store'
import { useSettingsStore } from '@/features/settings/store'
import { USE_MOCK_API } from '@/services/http'
import { queryAnalysis } from './api'

const STORAGE_KEY = 'ai-analyst:sessions:v1'

export type InspectorTab = 'charts' | 'data'

function loadSaved(): AnalysisSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as AnalysisSession[]) : []
  } catch {
    return []
  }
}

export const useAnalystStore = defineStore('analyst', () => {
  const datasetStore = useDatasetStore()
  const settingsStore = useSettingsStore()

  const sessions = ref<AnalysisSession[]>(loadSaved())
  const activeSessionId = ref<string | null>(null)
  const inspectorTab = ref<InspectorTab>('charts')
  const highlightedChartId = ref<string | null>(null)
  const isAnalyzing = ref(false)
  const analysisStage = ref('')
  let requestCounter = 0

  watch(
    sessions,
    () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.value))
      } catch {
        // Ignore storage quota errors
      }
    },
    { deep: true },
  )

  const activeSession = computed(
    () => sessions.value.find((s) => s.id === activeSessionId.value) ?? null,
  )

  const activeResult = computed<AnalysisResult | null>(() => {
    const session = activeSession.value
    if (!session) return null
    const message = session.messages.find((m) => m.result?.id === session.activeResultId)
    return message?.result ?? null
  })

  function startNewSession(datasetId?: string | null) {
    requestCounter += 1
    isAnalyzing.value = false
    analysisStage.value = ''
    if (datasetId !== undefined) {
      datasetStore.selectDataset(datasetId)
    }
    activeSessionId.value = null
    inspectorTab.value = 'charts'
  }

  function openSession(sessionId: string) {
    const target = sessions.value.find((s) => s.id === sessionId)
    if (!target) return
    if (!datasetStore.getById(target.datasetId)) {
      deleteSession(sessionId)
      return
    }
    requestCounter += 1
    isAnalyzing.value = false
    analysisStage.value = ''
    activeSessionId.value = target.id
    datasetStore.selectDataset(target.datasetId)
    inspectorTab.value = 'charts'
  }

  function selectResult(resultId: string | null) {
    highlightedChartId.value = null
    if (activeSession.value) {
      activeSession.value.activeResultId = resultId
    }
    if (resultId) {
      inspectorTab.value = 'charts'
    }
  }

  function highlightOverviewChart(chartId: string) {
    if (activeSession.value) {
      activeSession.value.activeResultId = null
    }
    inspectorTab.value = 'charts'
    highlightedChartId.value = chartId
  }

  function setActiveChartType(type: ChartType) {
    if (activeResult.value) {
      activeResult.value.chart.type = type
    }
  }

  async function sendPrompt(prompt: string) {
    const dataset = datasetStore.activeDataset
    const trimmed = prompt.trim()
    if (!dataset || !trimmed || isAnalyzing.value) return

    let session = activeSession.value
    if (!session || session.datasetId !== dataset.id) {
      session = {
        id: crypto.randomUUID(),
        title: trimmed.length > 36 ? `${trimmed.slice(0, 36)}…` : trimmed,
        datasetId: dataset.id,
        updatedAt: new Date().toISOString(),
        messages: [],
        activeResultId: null,
      }
      sessions.value.unshift(session)
      activeSessionId.value = session.id
    }

    session.messages.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    })
    session.updatedAt = new Date().toISOString()

    const currentRequest = ++requestCounter
    isAnalyzing.value = true
    analysisStage.value = 'Planning query'

    try {
      if (USE_MOCK_API) {
        await new Promise((resolve) => setTimeout(resolve, 320))
        if (currentRequest !== requestCounter) return
        analysisStage.value = 'Running calculation'
        await new Promise((resolve) => setTimeout(resolve, 360))
        if (currentRequest !== requestCounter) return
      } else {
        analysisStage.value = 'Running calculation'
      }

      const result = await queryAnalysis({
        dataset,
        prompt: trimmed,
        model: settingsStore.model,
        sessionId: session.id,
      })
      if (currentRequest !== requestCounter) return

      session.messages.push({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: result.summary,
        createdAt: new Date().toISOString(),
        result,
      })
      session.activeResultId = result.id
      session.updatedAt = new Date().toISOString()
      inspectorTab.value = 'charts'
    } catch (error) {
      if (currentRequest !== requestCounter) return
      const message = error instanceof Error ? error.message : 'Analysis request failed.'
      session.messages.push({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: message,
        createdAt: new Date().toISOString(),
      })
    } finally {
      if (currentRequest === requestCounter) {
        isAnalyzing.value = false
        analysisStage.value = ''
      }
    }
  }

  function deleteSession(sessionId: string) {
    sessions.value = sessions.value.filter((s) => s.id !== sessionId)
    if (activeSessionId.value === sessionId) {
      activeSessionId.value = null
    }
  }

  function removeSessionsForDataset(datasetId: string) {
    sessions.value = sessions.value.filter((s) => s.datasetId !== datasetId)
    if (activeSession.value?.datasetId === datasetId) {
      activeSessionId.value = null
    }
  }

  return {
    sessions,
    activeSessionId,
    activeSession,
    activeResult,
    inspectorTab,
    highlightedChartId,
    isAnalyzing,
    analysisStage,
    startNewSession,
    openSession,
    selectResult,
    highlightOverviewChart,
    setActiveChartType,
    sendPrompt,
    deleteSession,
    removeSessionsForDataset,
  }
})
