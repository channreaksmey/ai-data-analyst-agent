import type { ColumnProfile, Dataset } from '@/features/datasets/types'
import type { AnalysisResult } from '@/features/analyst/types'
import type { ChartType } from '@/features/visualizations/types'
import { buildCustomChart, buildHistogramData } from './sampleDatasets'

function cloneChart<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function detectRequestedChartType(lower: string): ChartType | undefined {
  if (lower.includes('pie') || lower.includes('donut')) return 'pie'
  if (lower.includes('scatter') || lower.includes('correlation')) return 'scatter'
  if (lower.includes('area')) return 'area'
  if (lower.includes('line') || lower.includes('trend')) return 'line'
  if (lower.includes('histogram')) return 'histogram'
  if (lower.includes('horizontal')) return 'horizontal_bar'
  if (lower.includes('bar')) return 'bar'
  return undefined
}

function findMentionedColumns(dataset: Dataset, lower: string): ColumnProfile[] {
  return dataset.columns.filter((col) => {
    const exact = col.name.toLowerCase()
    const spaced = exact.replace(/_/g, ' ')
    const baseToken = exact.split('_')[0]
    return (
      lower.includes(exact) ||
      lower.includes(spaced) ||
      (baseToken.length >= 4 && lower.includes(baseToken))
    )
  })
}

export function generateMockAnalysis(dataset: Dataset, prompt: string): AnalysisResult {
  const lower = prompt.toLowerCase()

  if (dataset.id === 'ds-sales-2026' && (lower.includes('stands out') || lower.includes('summary'))) {
    const primary = dataset.overviewCharts[0]
    return {
      id: crypto.randomUUID(),
      summary: 'Revenue rose each month from January to June (+65.8%). Cloud led all four categories at $412.6k.',
      metrics: [
        { label: 'Total Revenue', value: '$939.8k' },
        { label: 'Top Category', value: 'Cloud' },
        { label: 'Growth', value: '+65.8%' },
      ],
      chart: { ...cloneChart(primary), id: crypto.randomUUID() },
    }
  }

  if (dataset.id === 'ds-sales-2026' && lower.includes('region') && (lower.includes('lead') || lower.includes('which'))) {
    const regionChart = dataset.overviewCharts.find((c) => c.xField === 'region')
    if (regionChart) {
      return {
        id: crypto.randomUUID(),
        summary: 'North America leads all regions with $394.0k (41.9% of total revenue), followed by Europe ($268.0k).',
        metrics: [
          { label: 'Top Region', value: 'North America' },
          { label: 'Share', value: '41.9%' },
          { label: 'Total', value: '$939.8k' },
        ],
        chart: { ...cloneChart(regionChart), id: crypto.randomUUID() },
      }
    }
  }

  if (lower.includes('missing') || lower.includes('quality') || lower.includes('duplicate')) {
    const completeness = (
      (1 - dataset.missingCells / Math.max(1, dataset.rowCount * dataset.columnCount)) *
      100
    ).toFixed(2)

    return {
      id: crypto.randomUUID(),
      summary: `${dataset.name} is ${completeness}% complete with ${dataset.missingCells} missing cells and ${dataset.duplicateRows} duplicate rows.`,
      metrics: [
        { label: 'Completeness', value: `${completeness}%` },
        { label: 'Missing Cells', value: String(dataset.missingCells) },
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
    }
  }

  if (lower.includes('headcount')) {
    const headcountChart = dataset.overviewCharts.find((c) =>
      c.title.toLowerCase().includes('headcount'),
    )
    if (headcountChart) {
      return {
        id: crypto.randomUUID(),
        summary: `Engineering is the largest department with 168 employees (40% of ${dataset.rowCount} total).`,
        metrics: [
          { label: 'Largest Dept', value: 'Engineering' },
          { label: 'Headcount', value: String(dataset.rowCount) },
          { label: 'Departments', value: '5' },
        ],
        chart: { ...cloneChart(headcountChart), id: crypto.randomUUID() },
      }
    }
  }

  const requestedType = detectRequestedChartType(lower)
  const mentionedCols = findMentionedColumns(dataset, lower)

  if (mentionedCols.length >= 2) {
    const xCol =
      mentionedCols.find((c) => c.kind === 'temporal') ??
      mentionedCols.find((c) => c.kind === 'qualitative') ??
      mentionedCols[0]
    const yCol =
      mentionedCols.find((c) => c.name !== xCol.name && c.kind === 'quantitative') ??
      mentionedCols.find((c) => c.name !== xCol.name)

    if (yCol) {
      const chart = buildCustomChart(
        dataset,
        xCol.name,
        yCol.kind === 'quantitative' ? yCol.name : '__count__',
        requestedType,
      )
      return {
        id: crypto.randomUUID(),
        summary: `Generated ${chart.title} (${chart.type.replace('_', ' ')}) from ${dataset.name}.`,
        metrics: [
          { label: 'X Axis', value: chart.xField },
          { label: 'Y Axis', value: chart.yField },
          { label: 'Points', value: String(chart.data.length) },
        ],
        chart,
      }
    }
  }

  if (mentionedCols.length === 1 && (requestedType || lower.includes('plot') || lower.includes('chart') || lower.includes('show'))) {
    const target = mentionedCols[0]
    const chart =
      target.kind === 'quantitative' && (requestedType === 'histogram' || lower.includes('distribution'))
        ? buildCustomChart(dataset, target.name, '__count__', 'histogram')
        : target.kind === 'qualitative' || target.kind === 'temporal'
          ? buildCustomChart(
              dataset,
              target.name,
              dataset.columns.find((c) => c.kind === 'quantitative')?.name ?? '__count__',
              requestedType,
            )
          : buildCustomChart(
              dataset,
              dataset.columns.find((c) => c.kind === 'temporal' || c.kind === 'qualitative')?.name ?? target.name,
              target.name,
              requestedType,
            )

    return {
      id: crypto.randomUUID(),
      summary: `Generated ${chart.title} from ${dataset.name}.`,
      metrics: [
        { label: 'X Axis', value: chart.xField },
        { label: 'Y Axis', value: chart.yField },
        { label: 'Points', value: String(chart.data.length) },
      ],
      chart,
    }
  }

  if (lower.includes('correlation') || lower.includes('vs') || lower.includes('scatter')) {
    const scatterChart = dataset.overviewCharts.find((c) => c.type === 'scatter')
    if (scatterChart) {
      return {
        id: crypto.randomUUID(),
        summary: `Positive relationship observed between ${scatterChart.xField} and ${scatterChart.yField} across ${dataset.rowCount.toLocaleString()} rows.`,
        metrics: [
          { label: 'X Axis', value: scatterChart.xField },
          { label: 'Y Axis', value: scatterChart.yField },
          { label: 'Rows', value: dataset.rowCount.toLocaleString() },
        ],
        chart: { ...cloneChart(scatterChart), id: crypto.randomUUID() },
      }
    }
  }

  if (lower.includes('category') || lower.includes('department') || lower.includes('breakdown')) {
    const existing = dataset.overviewCharts.find(
      (c) => c.type === 'bar' || c.type === 'horizontal_bar',
    )
    if (existing) {
      const topRow = existing.data[0]
      const topLabel = topRow ? String(topRow[existing.xField] ?? '—') : '—'
      return {
        id: crypto.randomUUID(),
        summary: `${topLabel} ranks highest in ${existing.title.toLowerCase()} across ${dataset.rowCount.toLocaleString()} records.`,
        metrics: [
          { label: 'Top Group', value: topLabel },
          { label: 'Groups', value: String(existing.data.length) },
          { label: 'Rows', value: dataset.rowCount.toLocaleString() },
        ],
        chart: { ...cloneChart(existing), id: crypto.randomUUID() },
      }
    }
  }

  if (lower.includes('histogram') || lower.includes('distribution')) {
    const existingHist = dataset.overviewCharts.find((c) => c.type === 'histogram')
    if (existingHist) {
      return {
        id: crypto.randomUUID(),
        summary: `Distribution computed across ${existingHist.data.length} buckets for ${dataset.name}.`,
        metrics: [
          { label: 'Buckets', value: String(existingHist.data.length) },
          { label: 'Records', value: dataset.rowCount.toLocaleString() },
        ],
        chart: { ...cloneChart(existingHist), id: crypto.randomUUID() },
      }
    }

    const quantCol = dataset.columns.find((c) => c.kind === 'quantitative')
    if (quantCol) {
      const data = buildHistogramData(dataset.previewRows, quantCol.name)
      return {
        id: crypto.randomUUID(),
        summary: `Computed distribution for ${quantCol.name} across ${dataset.rowCount.toLocaleString()} records.`,
        metrics: [
          { label: 'Column', value: quantCol.name },
          { label: 'Buckets', value: String(data.length) },
          { label: 'Records', value: dataset.rowCount.toLocaleString() },
        ],
        chart: {
          id: crypto.randomUUID(),
          title: `${quantCol.name} Distribution`,
          type: 'histogram',
          allowedTypes: ['histogram', 'bar'],
          xField: 'bucket',
          yField: 'count',
          data,
        },
      }
    }
  }

  const primaryChart = dataset.overviewCharts[0] ?? {
    id: crypto.randomUUID(),
    title: 'Column Summary',
    type: 'bar' as const,
    allowedTypes: ['bar' as const],
    xField: 'column',
    yField: 'unique',
    data: dataset.columns.map((c) => ({ column: c.name, unique: c.uniqueCount })),
  }

  return {
    id: crypto.randomUUID(),
    summary: `Computed overview for ${dataset.name} across ${dataset.rowCount.toLocaleString()} rows and ${dataset.columnCount} columns.`,
    metrics: [
      { label: 'Rows', value: dataset.rowCount.toLocaleString() },
      { label: 'Columns', value: String(dataset.columnCount) },
      { label: 'Missing', value: String(dataset.missingCells) },
    ],
    chart: { ...cloneChart(primaryChart), id: crypto.randomUUID() },
  }
}
