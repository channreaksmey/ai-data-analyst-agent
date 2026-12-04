import type { ChartSpec } from '@/features/visualizations/types'

export interface MetricItem {
  label: string
  value: string
}

export interface AnalysisResult {
  id: string
  summary: string
  metrics: MetricItem[]
  chart: ChartSpec
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  result?: AnalysisResult
}

export interface AnalysisSession {
  id: string
  title: string
  datasetId: string
  updatedAt: string
  messages: ChatMessage[]
  activeResultId: string | null
}
