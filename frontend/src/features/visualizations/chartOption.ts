import type { EChartsOption } from 'echarts'
import type { ChartSpec } from './types'

const PALETTE = ['#2563eb', '#0f172a', '#10b981', '#6366f1', '#f59e0b', '#ec4899']

export function buildChartOption(spec: ChartSpec): EChartsOption {
  const xValues = spec.data.map((row) => String(row[spec.xField] ?? ''))
  const yValues = spec.data.map((row) => Number(row[spec.yField] ?? 0))

  const baseAxis = {
    axisLine: { lineStyle: { color: '#e2e8f0' } },
    axisTick: { show: false },
    axisLabel: { color: '#64748b', fontSize: 11.5 },
  }

  const splitLine = { lineStyle: { color: '#f1f5f9' } }

  if (spec.type === 'pie') {
    return {
      color: PALETTE,
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, textStyle: { color: '#64748b', fontSize: 11.5 } },
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '44%'],
          itemStyle: { borderRadius: 6, borderColor: '#ffffff', borderWidth: 2 },
          label: { show: false },
          data: spec.data.map((row) => ({
            name: String(row[spec.xField] ?? ''),
            value: Number(row[spec.yField] ?? 0),
          })),
        },
      ],
    }
  }

  if (spec.type === 'scatter') {
    return {
      color: PALETTE,
      tooltip: { trigger: 'item' },
      grid: { top: 20, right: 20, bottom: 32, left: 16, containLabel: true },
      xAxis: { type: 'value', name: spec.xField, nameLocation: 'middle', nameGap: 22, ...baseAxis, splitLine },
      yAxis: { type: 'value', name: spec.yField, ...baseAxis, splitLine },
      series: [
        {
          type: 'scatter',
          symbolSize: 10,
          data: spec.data.map((row) => [Number(row[spec.xField] ?? 0), Number(row[spec.yField] ?? 0)]),
        },
      ],
    }
  }

  if (spec.type === 'horizontal_bar') {
    return {
      color: PALETTE,
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { top: 12, right: 20, bottom: 16, left: 12, containLabel: true },
      xAxis: { type: 'value', ...baseAxis, splitLine },
      yAxis: { type: 'category', data: xValues, inverse: true, ...baseAxis },
      series: [
        {
          type: 'bar',
          data: yValues,
          barMaxWidth: 22,
          itemStyle: { borderRadius: [0, 6, 6, 0] },
        },
      ],
    }
  }

  if (spec.type === 'line' || spec.type === 'area') {
    return {
      color: PALETTE,
      tooltip: { trigger: 'axis' },
      grid: { top: 16, right: 16, bottom: 16, left: 12, containLabel: true },
      xAxis: { type: 'category', data: xValues, boundaryGap: false, ...baseAxis },
      yAxis: { type: 'value', ...baseAxis, splitLine },
      series: [
        {
          type: 'line',
          data: yValues,
          smooth: true,
          symbolSize: 6,
          lineStyle: { width: 2.5 },
          areaStyle: spec.type === 'area' ? { opacity: 0.14 } : undefined,
        },
      ],
    }
  }

  return {
    color: PALETTE,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { top: 16, right: 16, bottom: 16, left: 12, containLabel: true },
    xAxis: { type: 'category', data: xValues, ...baseAxis },
    yAxis: { type: 'value', ...baseAxis, splitLine },
    series: [
      {
        type: 'bar',
        data: yValues,
        barCategoryGap: spec.type === 'histogram' ? '6%' : '36%',
        barMaxWidth: spec.type === 'histogram' ? 64 : 36,
        itemStyle: { borderRadius: [6, 6, 0, 0] },
      },
    ],
  }
}
