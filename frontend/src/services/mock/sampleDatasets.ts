import type { ColumnKind, ColumnProfile, Dataset } from '@/features/datasets/types'
import type { ChartSpec, ChartType } from '@/features/visualizations/types'

const MAX_FILE_BYTES = 20 * 1024 * 1024

export const SAMPLE_DATASETS: Dataset[] = [
  {
    id: 'ds-sales-2026',
    name: 'sales_2026.csv',
    fileType: 'csv',
    sizeBytes: 248_900,
    rowCount: 1240,
    columnCount: 6,
    missingCells: 8,
    duplicateRows: 2,
    uploadedAt: '2026-11-28T09:15:00Z',
    columns: [
      { name: 'month', kind: 'temporal', missingCount: 0, uniqueCount: 6 },
      { name: 'category', kind: 'qualitative', missingCount: 0, uniqueCount: 4 },
      { name: 'region', kind: 'qualitative', missingCount: 2, uniqueCount: 4 },
      { name: 'revenue', kind: 'quantitative', missingCount: 0, uniqueCount: 1180 },
      { name: 'units_sold', kind: 'quantitative', missingCount: 4, uniqueCount: 210 },
      { name: 'margin_pct', kind: 'quantitative', missingCount: 2, uniqueCount: 95 },
    ],
    previewRows: [
      { month: '2026-01', category: 'Cloud', region: 'North America', revenue: 48200, units_sold: 142, margin_pct: 64.2 },
      { month: '2026-01', category: 'Analytics', region: 'Europe', revenue: 31900, units_sold: 98, margin_pct: 58.5 },
      { month: '2026-02', category: 'Cloud', region: 'APAC', revenue: 52400, units_sold: 161, margin_pct: 66.1 },
      { month: '2026-02', category: 'Security', region: 'North America', revenue: 29800, units_sold: 84, margin_pct: 61.0 },
      { month: '2026-03', category: 'Automation', region: 'Europe', revenue: 36400, units_sold: 112, margin_pct: 55.4 },
      { month: '2026-04', category: 'Cloud', region: 'North America', revenue: 61200, units_sold: 185, margin_pct: 67.8 },
    ],
    suggestedPrompts: [
      'Monthly revenue trend',
      'Revenue by product category',
      'Units sold vs revenue correlation',
      'Data quality & missing values check',
    ],
    overviewCharts: [
      {
        id: 'chart-sales-trend',
        title: 'Monthly Revenue',
        type: 'line',
        allowedTypes: ['line', 'area', 'bar'],
        xField: 'month',
        yField: 'revenue',
        data: [
          { month: 'Jan', revenue: 118400 },
          { month: 'Feb', revenue: 132600 },
          { month: 'Mar', revenue: 149200 },
          { month: 'Apr', revenue: 164800 },
          { month: 'May', revenue: 178500 },
          { month: 'Jun', revenue: 196300 },
        ],
      },
      {
        id: 'chart-sales-category',
        title: 'Revenue by Category',
        type: 'bar',
        allowedTypes: ['bar', 'horizontal_bar', 'pie'],
        xField: 'category',
        yField: 'revenue',
        data: [
          { category: 'Cloud', revenue: 412600 },
          { category: 'Analytics', revenue: 238400 },
          { category: 'Automation', revenue: 164200 },
          { category: 'Security', revenue: 124600 },
        ],
      },
      {
        id: 'chart-sales-region',
        title: 'Revenue by Region',
        type: 'pie',
        allowedTypes: ['pie', 'horizontal_bar', 'bar'],
        xField: 'region',
        yField: 'revenue',
        data: [
          { region: 'North America', revenue: 394000 },
          { region: 'Europe', revenue: 268000 },
          { region: 'APAC', revenue: 192000 },
          { region: 'LATAM', revenue: 85800 },
        ],
      },
      {
        id: 'chart-sales-scatter',
        title: 'Units Sold vs Revenue',
        type: 'scatter',
        allowedTypes: ['scatter'],
        xField: 'units_sold',
        yField: 'revenue',
        data: [
          { units_sold: 84, revenue: 29800 },
          { units_sold: 98, revenue: 31900 },
          { units_sold: 112, revenue: 36400 },
          { units_sold: 142, revenue: 48200 },
          { units_sold: 161, revenue: 52400 },
          { units_sold: 185, revenue: 61200 },
        ],
      },
    ],
  },
  {
    id: 'ds-employees-hr',
    name: 'employees_hr.csv',
    fileType: 'csv',
    sizeBytes: 96_420,
    rowCount: 420,
    columnCount: 5,
    missingCells: 3,
    duplicateRows: 0,
    uploadedAt: '2026-11-24T14:40:00Z',
    columns: [
      { name: 'department', kind: 'qualitative', missingCount: 0, uniqueCount: 5 },
      { name: 'level', kind: 'qualitative', missingCount: 0, uniqueCount: 4 },
      { name: 'salary_usd', kind: 'quantitative', missingCount: 1, uniqueCount: 180 },
      { name: 'tenure_years', kind: 'quantitative', missingCount: 0, uniqueCount: 14 },
      { name: 'satisfaction', kind: 'quantitative', missingCount: 2, uniqueCount: 28 },
    ],
    previewRows: [
      { department: 'Engineering', level: 'Senior', salary_usd: 142000, tenure_years: 4.5, satisfaction: 4.4 },
      { department: 'Product', level: 'Mid', salary_usd: 112000, tenure_years: 2.3, satisfaction: 4.1 },
      { department: 'Data', level: 'Senior', salary_usd: 138000, tenure_years: 3.8, satisfaction: 4.6 },
      { department: 'Design', level: 'Lead', salary_usd: 134000, tenure_years: 5.1, satisfaction: 4.5 },
      { department: 'Sales', level: 'Junior', salary_usd: 78000, tenure_years: 1.2, satisfaction: 3.8 },
    ],
    suggestedPrompts: [
      'Average salary by department',
      'Headcount distribution by department',
      'Tenure vs salary correlation',
      'Salary distribution histogram',
    ],
    overviewCharts: [
      {
        id: 'chart-hr-salary',
        title: 'Avg Salary by Department',
        type: 'horizontal_bar',
        allowedTypes: ['horizontal_bar', 'bar'],
        xField: 'department',
        yField: 'salary_usd',
        data: [
          { department: 'Engineering', salary_usd: 136500 },
          { department: 'Data', salary_usd: 131200 },
          { department: 'Product', salary_usd: 124000 },
          { department: 'Design', salary_usd: 118400 },
          { department: 'Sales', salary_usd: 94800 },
        ],
      },
      {
        id: 'chart-hr-headcount',
        title: 'Headcount by Department',
        type: 'pie',
        allowedTypes: ['pie', 'bar', 'horizontal_bar'],
        xField: 'department',
        yField: 'employees',
        data: [
          { department: 'Engineering', employees: 168 },
          { department: 'Sales', employees: 94 },
          { department: 'Product', employees: 62 },
          { department: 'Data', employees: 54 },
          { department: 'Design', employees: 42 },
        ],
      },
      {
        id: 'chart-hr-tenure',
        title: 'Tenure vs Salary',
        type: 'scatter',
        allowedTypes: ['scatter'],
        xField: 'tenure_years',
        yField: 'salary_usd',
        data: [
          { tenure_years: 1.2, salary_usd: 78000 },
          { tenure_years: 2.3, salary_usd: 112000 },
          { tenure_years: 3.8, salary_usd: 138000 },
          { tenure_years: 4.5, salary_usd: 142000 },
          { tenure_years: 5.1, salary_usd: 134000 },
          { tenure_years: 6.4, salary_usd: 158000 },
        ],
      },
      {
        id: 'chart-hr-dist',
        title: 'Salary Distribution',
        type: 'histogram',
        allowedTypes: ['histogram', 'bar'],
        xField: 'bucket',
        yField: 'count',
        data: [
          { bucket: '70k–90k', count: 52 },
          { bucket: '90k–110k', count: 94 },
          { bucket: '110k–130k', count: 138 },
          { bucket: '130k–150k', count: 96 },
          { bucket: '150k+', count: 40 },
        ],
      },
    ],
  },
]

function parseCsvRow(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      cells.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }

  cells.push(current.trim())
  return cells
}

function detectColumnKind(values: string[]): ColumnKind {
  const nonEmpty = values.filter((v) => v !== '')
  if (nonEmpty.length === 0) return 'qualitative'

  const numericRatio =
    nonEmpty.filter((v) => !Number.isNaN(Number(v.replace(/[$,%\s,]/g, '')))).length /
    nonEmpty.length
  if (numericRatio >= 0.8) return 'quantitative'

  const datePattern = /^\d{4}[-/]\d{1,2}([-/]\d{1,2})?$/
  const dateRatio = nonEmpty.filter((v) => datePattern.test(v)).length / nonEmpty.length
  if (dateRatio >= 0.8) return 'temporal'

  return 'qualitative'
}

export function buildHistogramData(
  rows: Record<string, string | number | null>[],
  field: string,
  bins = 5,
): Record<string, string | number>[] {
  const values = rows
    .map((r) => Number(r[field]))
    .filter((v) => !Number.isNaN(v))

  if (values.length === 0) return []

  const min = Math.min(...values)
  const max = Math.max(...values)
  if (min === max) {
    return [{ bucket: String(min), count: values.length }]
  }

  const step = (max - min) / bins
  const counts = Array.from({ length: bins }, () => 0)

  for (const val of values) {
    const idx = Math.min(bins - 1, Math.floor((val - min) / step))
    counts[idx] += 1
  }

  return counts.map((count, i) => {
    const start = Math.round(min + i * step)
    const end = Math.round(min + (i + 1) * step)
    return { bucket: `${start}–${end}`, count }
  })
}

export function getAllowedChartTypes(
  xKind: ColumnKind,
  yKind: ColumnKind | 'count',
  categoryCount: number,
): ChartType[] {
  if (yKind === 'count') {
    if (xKind === 'quantitative') return ['histogram', 'bar']
    return categoryCount <= 5 ? ['bar', 'horizontal_bar', 'pie'] : ['horizontal_bar', 'bar']
  }

  if (xKind === 'temporal') return ['line', 'area', 'bar']
  if (xKind === 'quantitative' && yKind === 'quantitative') return ['scatter']
  return categoryCount <= 5 ? ['bar', 'horizontal_bar', 'pie'] : ['bar', 'horizontal_bar']
}

export function buildCustomChart(
  dataset: Dataset,
  xColName: string,
  yColName: string | '__count__',
  preferredType?: ChartType,
): ChartSpec {
  const xCol = dataset.columns.find((c) => c.name === xColName)
  const yCol = yColName === '__count__' ? null : dataset.columns.find((c) => c.name === yColName)
  const xKind = xCol?.kind ?? 'qualitative'
  const yKind = yCol ? yCol.kind : 'count'

  if (yCol && xKind === 'quantitative' && yKind === 'quantitative') {
    const data = dataset.previewRows.map((row) => ({
      [xColName]: Number(row[xColName] ?? 0),
      [yCol.name]: Number(row[yCol.name] ?? 0),
    }))
    return {
      id: crypto.randomUUID(),
      title: `${yCol.name} vs ${xColName}`,
      type: 'scatter',
      allowedTypes: ['scatter'],
      xField: xColName,
      yField: yCol.name,
      data,
    }
  }

  if (!yCol && xKind === 'quantitative') {
    const data = buildHistogramData(dataset.previewRows, xColName)
    const allowed: ChartType[] = ['histogram', 'bar']
    return {
      id: crypto.randomUUID(),
      title: `${xColName} distribution`,
      type: preferredType && allowed.includes(preferredType) ? preferredType : 'histogram',
      allowedTypes: allowed,
      xField: 'bucket',
      yField: 'count',
      data,
    }
  }

  const aggregatedMap = new Map<string, number>()
  for (const row of dataset.previewRows) {
    const key = String(row[xColName] ?? 'Unknown')
    const delta = yCol ? Number(row[yCol.name] ?? 0) : 1
    aggregatedMap.set(key, (aggregatedMap.get(key) ?? 0) + (Number.isNaN(delta) ? 0 : delta))
  }

  const yField = yCol ? yCol.name : 'count'
  const data = Array.from(aggregatedMap.entries())
    .map(([k, v]) => ({ [xColName]: k, [yField]: Math.round(v * 100) / 100 }))
    .slice(0, 12)

  const allowedTypes = getAllowedChartTypes(xKind, yKind, data.length)
  const type =
    preferredType && allowedTypes.includes(preferredType) ? preferredType : allowedTypes[0]

  return {
    id: crypto.randomUUID(),
    title: yCol ? `${yCol.name} by ${xColName}` : `Count by ${xColName}`,
    type,
    allowedTypes,
    xField: xColName,
    yField,
    data,
  }
}

function buildAutoCharts(
  columns: ColumnProfile[],
  rows: Record<string, string | number | null>[],
): ChartSpec[] {
  const charts: ChartSpec[] = []
  const temporalCols = columns.filter((c) => c.kind === 'temporal')
  const qualitativeCols = columns.filter((c) => c.kind === 'qualitative')
  const quantitativeCols = columns.filter((c) => c.kind === 'quantitative')

  if (temporalCols[0] && quantitativeCols[0]) {
    charts.push({
      id: crypto.randomUUID(),
      title: `${quantitativeCols[0].name} over ${temporalCols[0].name}`,
      type: 'line',
      allowedTypes: ['line', 'area', 'bar'],
      xField: temporalCols[0].name,
      yField: quantitativeCols[0].name,
      data: rows.slice(0, 12),
    })
  }

  if (qualitativeCols[0] && quantitativeCols[0]) {
    const xCol = qualitativeCols[0].name
    const yCol = quantitativeCols[0].name
    const totals = new Map<string, number>()
    for (const row of rows) {
      const key = String(row[xCol] ?? 'Unknown')
      const val = Number(row[yCol] ?? 0)
      totals.set(key, (totals.get(key) ?? 0) + (Number.isNaN(val) ? 0 : val))
    }
    const aggregated = Array.from(totals.entries())
      .map(([k, v]) => ({ [xCol]: k, [yCol]: Math.round(v * 100) / 100 }))
      .sort((a, b) => Number(b[yCol]) - Number(a[yCol]))
      .slice(0, 10)

    charts.push({
      id: crypto.randomUUID(),
      title: `${yCol} by ${xCol}`,
      type: aggregated.length > 6 ? 'horizontal_bar' : 'bar',
      allowedTypes: aggregated.length <= 5 ? ['bar', 'horizontal_bar', 'pie'] : ['bar', 'horizontal_bar'],
      xField: xCol,
      yField: yCol,
      data: aggregated,
    })
  }

  if (quantitativeCols.length >= 2) {
    const xCol = quantitativeCols[1].name
    const yCol = quantitativeCols[0].name
    charts.push({
      id: crypto.randomUUID(),
      title: `${yCol} vs ${xCol}`,
      type: 'scatter',
      allowedTypes: ['scatter'],
      xField: xCol,
      yField: yCol,
      data: rows.slice(0, 40).map((row) => ({
        [xCol]: Number(row[xCol] ?? 0),
        [yCol]: Number(row[yCol] ?? 0),
      })),
    })
  }

  if (qualitativeCols[0]) {
    const xCol = qualitativeCols[0].name
    const counts = new Map<string, number>()
    for (const row of rows) {
      const key = String(row[xCol] ?? 'Unknown')
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const aggregated = Array.from(counts.entries())
      .map(([k, v]) => ({ [xCol]: k, count: v }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    charts.push({
      id: crypto.randomUUID(),
      title: `Count by ${xCol}`,
      type: aggregated.length <= 5 ? 'pie' : 'horizontal_bar',
      allowedTypes: aggregated.length <= 5 ? ['pie', 'horizontal_bar', 'bar'] : ['horizontal_bar', 'bar'],
      xField: xCol,
      yField: 'count',
      data: aggregated,
    })
  }

  if (charts.length === 0 && quantitativeCols[0]) {
    const col = quantitativeCols[0].name
    charts.push({
      id: crypto.randomUUID(),
      title: `Distribution of ${col}`,
      type: 'histogram',
      allowedTypes: ['histogram', 'bar'],
      xField: 'bucket',
      yField: 'count',
      data: buildHistogramData(rows, col),
    })
  }

  return charts.slice(0, 4)
}

export async function parseUploadedFile(file: File): Promise<Dataset> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('File exceeds the 20 MB limit.')
  }

  const lowerName = file.name.toLowerCase()
  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    throw new Error('Excel (.xlsx) parsing requires the backend API. Upload a .csv file in mock mode.')
  }

  if (!lowerName.endsWith('.csv')) {
    throw new Error('Unsupported file format. Please upload a .csv file.')
  }

  const text = await file.text()
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    throw new Error('CSV file must include a header row and at least one data row.')
  }

  const headers = parseCsvRow(lines[0]).filter(Boolean)
  if (headers.length === 0) {
    throw new Error('CSV header row is empty.')
  }

  const rawRows = lines.slice(1).map(parseCsvRow)

  let missingCells = 0
  const columns: ColumnProfile[] = headers.map((name, colIdx) => {
    const colValues = rawRows.map((row) => row[colIdx] ?? '')
    const colMissing = colValues.filter((v) => v === '').length
    missingCells += colMissing
    return {
      name,
      kind: detectColumnKind(colValues),
      missingCount: colMissing,
      uniqueCount: new Set(colValues.filter(Boolean)).size,
    }
  })

  const parsedRows = rawRows.map((row) => {
    const record: Record<string, string | number | null> = {}
    headers.forEach((header, idx) => {
      const val = row[idx] ?? ''
      if (val === '') {
        record[header] = null
      } else if (columns[idx].kind === 'quantitative') {
        const parsed = Number(val.replace(/[$,%\s,]/g, ''))
        record[header] = Number.isNaN(parsed) ? val : parsed
      } else {
        record[header] = val
      }
    })
    return record
  })

  const seen = new Set<string>()
  let duplicateRows = 0
  for (const line of lines.slice(1)) {
    if (seen.has(line)) duplicateRows += 1
    else seen.add(line)
  }

  const quant = columns.find((c) => c.kind === 'quantitative')?.name
  const qual = columns.find((c) => c.kind === 'qualitative')?.name
  const temp = columns.find((c) => c.kind === 'temporal')?.name

  const suggestedPrompts = [
    temp && quant ? `${quant} trend by ${temp}` : null,
    qual && quant ? `${quant} breakdown by ${qual}` : null,
    quant ? `Distribution of ${quant}` : null,
    'Data quality & missing values check',
  ].filter((p): p is string => Boolean(p))

  return {
    id: crypto.randomUUID(),
    name: file.name,
    fileType: 'csv',
    sizeBytes: file.size,
    rowCount: rawRows.length,
    columnCount: headers.length,
    missingCells,
    duplicateRows,
    uploadedAt: new Date().toISOString(),
    columns,
    previewRows: parsedRows.slice(0, 50),
    suggestedPrompts,
    overviewCharts: buildAutoCharts(columns, parsedRows),
  }
}
