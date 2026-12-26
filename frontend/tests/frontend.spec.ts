import { describe, expect, it } from 'vitest'
import { SAMPLE_DATASETS, buildCustomChart, parseUploadedFile } from '../src/services/mock/sampleDatasets'
import { generateMockAnalysis } from '../src/services/mock/mockAnalyst'
import { buildChartOption } from '../src/features/visualizations/chartOption'

describe('CSV upload parser', () => {
  it('parses quoted commas, detects column kinds, and computes data health', async () => {
    const csv = [
      'date,city,revenue',
      '2026-01-01,"New York, NY","$1,200"',
      '2026-01-02,"Austin, TX","$950"',
      '2026-01-02,"Austin, TX","$950"',
      '2026-01-03,"Boston, MA",',
    ].join('\n')

    const file = new File([csv], 'cities.csv', { type: 'text/csv' })
    const dataset = await parseUploadedFile(file)

    expect(dataset.rowCount).toBe(4)
    expect(dataset.columnCount).toBe(3)
    expect(dataset.missingCells).toBe(1)
    expect(dataset.duplicateRows).toBe(1)
    expect(dataset.columns.map((c) => c.kind)).toEqual(['temporal', 'qualitative', 'quantitative'])
    expect(dataset.previewRows[0].city).toBe('New York, NY')
    expect(dataset.previewRows[0].revenue).toBe(1200)
    expect(dataset.overviewCharts.length).toBeGreaterThanOrEqual(2)
  })

  it('rejects unsupported extensions and Excel files in mock mode', async () => {
    const xlsx = new File(['binary'], 'report.xlsx')
    await expect(parseUploadedFile(xlsx)).rejects.toThrow(/backend API/i)

    const txt = new File(['hello'], 'notes.txt')
    await expect(parseUploadedFile(txt)).rejects.toThrow(/unsupported file format/i)
  })
})

describe('Prompt analysis & dynamic chart generation', () => {
  it('builds a custom chart from column names and chart type mentioned in prompt', () => {
    const sales = SAMPLE_DATASETS[0]
    const result = generateMockAnalysis(sales, 'Pie chart of margin_pct by region')

    expect(result.chart.type).toBe('pie')
    expect(result.chart.xField).toBe('region')
    expect(result.chart.yField).toBe('margin_pct')
    expect(result.chart.data.length).toBeGreaterThan(0)
  })

  it('returns missing values breakdown for data quality prompts', () => {
    const hr = SAMPLE_DATASETS[1]
    const result = generateMockAnalysis(hr, 'Check for missing values')

    expect(result.chart.title).toBe('Missing Values by Column')
    expect(result.chart.data.length).toBe(hr.columnCount)
  })

  it('builds scatter chart when two quantitative columns are selected', () => {
    const sales = SAMPLE_DATASETS[0]
    const chart = buildCustomChart(sales, 'units_sold', 'revenue')

    expect(chart.type).toBe('scatter')
    expect(chart.allowedTypes).toEqual(['scatter'])
  })
})

describe('ECharts option builder', () => {
  it('generates right-aligned legend and center total for donut charts', () => {
    const pieSpec = SAMPLE_DATASETS[0].overviewCharts.find((c) => c.type === 'pie')!
    const option = buildChartOption(pieSpec)

    expect(option.legend).toMatchObject({ orient: 'vertical', right: 8 })
    expect(option.title).toMatchObject({ text: '939.8k', subtext: 'Total' })
  })

  it('formats scatter axis titles cleanly without clipping', () => {
    const scatterSpec = SAMPLE_DATASETS[0].overviewCharts.find((c) => c.type === 'scatter')!
    const option = buildChartOption(scatterSpec)

    expect(option.grid).toMatchObject({ containLabel: true })
    expect(option.xAxis).toMatchObject({ name: 'Units Sold' })
    expect(option.yAxis).toMatchObject({ name: 'Revenue' })
  })
})
