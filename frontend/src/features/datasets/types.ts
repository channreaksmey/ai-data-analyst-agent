import type { ChartSpec } from '@/features/visualizations/types'

export type ColumnKind = 'quantitative' | 'qualitative' | 'temporal'

export interface ColumnProfile {
  name: string
  kind: ColumnKind
  missingCount: number
  uniqueCount: number
}

export interface Dataset {
  id: string
  name: string
  fileType: 'csv' | 'xlsx'
  sizeBytes: number
  rowCount: number
  columnCount: number
  missingCells: number
  duplicateRows: number
  uploadedAt: string
  columns: ColumnProfile[]
  previewRows: Record<string, string | number | null>[]
  suggestedPrompts: string[]
  overviewCharts: ChartSpec[]
}
