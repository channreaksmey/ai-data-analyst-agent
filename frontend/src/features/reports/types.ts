import type { ChartSpec } from '@/features/visualizations/types'
import type { MetricItem } from '@/features/analyst/types'

export interface PinnedInsight {
  id: string
  title: string
  datasetName: string
  summary: string
  metrics: MetricItem[]
  chart: ChartSpec
  pinnedAt: string
}
