export type ChartType =
  | 'bar'
  | 'horizontal_bar'
  | 'line'
  | 'area'
  | 'pie'
  | 'scatter'
  | 'histogram'

export interface ChartSpec {
  id: string
  title: string
  type: ChartType
  allowedTypes: ChartType[]
  xField: string
  yField: string
  data: Record<string, string | number | null>[]
}
