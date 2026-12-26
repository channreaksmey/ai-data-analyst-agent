import type { EChartsOption } from 'echarts'
import type { ChartSpec } from './types'

const PALETTE = ['#2563eb', '#10b981', '#8b5cf6', '#f59e0b', '#0ea5e9', '#ec4899']
const FONT_FAMILY = "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif"

function formatCompact(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}k`
  return String(value)
}

function formatFieldLabel(name: string): string {
  return name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

const TOOLTIP_STYLE = {
  backgroundColor: '#0f172a',
  borderWidth: 0,
  padding: [8, 12],
  textStyle: {
    color: '#f8fafc',
    fontSize: 12,
    fontFamily: FONT_FAMILY,
  },
}

export function buildChartOption(spec: ChartSpec): EChartsOption {
  const xValues = spec.data.map((row) => String(row[spec.xField] ?? ''))
  const yValues = spec.data.map((row) => Number(row[spec.yField] ?? 0))

  const baseAxis = {
    axisLine: { lineStyle: { color: '#e2e8f0' } },
    axisTick: { show: false },
    axisLabel: { color: '#475569', fontSize: 12, fontFamily: FONT_FAMILY },
  }

  const valueAxis = {
    ...baseAxis,
    axisLine: { show: false },
    axisLabel: {
      color: '#64748b',
      fontSize: 11.5,
      fontFamily: FONT_FAMILY,
      formatter: (val: number) => formatCompact(val),
    },
    splitLine: { lineStyle: { color: '#f1f5f9' } },
  }

  if (spec.type === 'pie') {
    const total = yValues.reduce((sum, val) => sum + (Number.isNaN(val) ? 0 : val), 0)

    return {
      color: PALETTE,
      textStyle: { fontFamily: FONT_FAMILY },
      tooltip: { trigger: 'item', ...TOOLTIP_STYLE },
      legend: {
        orient: 'vertical',
        right: 8,
        top: 'middle',
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 14,
        textStyle: { color: '#334155', fontSize: 12, fontFamily: FONT_FAMILY },
      },
      title: {
        text: formatCompact(total),
        subtext: 'Total',
        left: '34%',
        top: '41%',
        textAlign: 'center',
        itemGap: 2,
        textStyle: {
          fontSize: 20,
          fontWeight: 700,
          color: '#0f172a',
          fontFamily: FONT_FAMILY,
        },
        subtextStyle: {
          fontSize: 12,
          color: '#64748b',
          fontFamily: FONT_FAMILY,
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['58%', '82%'],
          center: ['35%', '50%'],
          itemStyle: { borderRadius: 5, borderColor: '#ffffff', borderWidth: 3 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 4 },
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
      textStyle: { fontFamily: FONT_FAMILY },
      tooltip: { trigger: 'item', ...TOOLTIP_STYLE },
      grid: { top: 32, right: 20, bottom: 38, left: 14, containLabel: true },
      xAxis: {
        type: 'value',
        name: formatFieldLabel(spec.xField),
        nameLocation: 'middle',
        nameGap: 24,
        nameTextStyle: { color: '#64748b', fontSize: 11, fontWeight: 500, fontFamily: FONT_FAMILY },
        ...valueAxis,
        axisLine: { show: true, lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: {
        type: 'value',
        name: formatFieldLabel(spec.yField),
        nameGap: 12,
        nameTextStyle: { color: '#64748b', fontSize: 11, fontWeight: 500, fontFamily: FONT_FAMILY },
        ...valueAxis,
      },
      series: [
        {
          type: 'scatter',
          symbolSize: 11,
          itemStyle: {
            color: '#2563eb',
            opacity: 0.85,
            borderColor: '#ffffff',
            borderWidth: 1.5,
          },
          data: spec.data.map((row) => [Number(row[spec.xField] ?? 0), Number(row[spec.yField] ?? 0)]),
        },
      ],
    }
  }

  if (spec.type === 'horizontal_bar') {
    return {
      color: PALETTE,
      textStyle: { fontFamily: FONT_FAMILY },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...TOOLTIP_STYLE },
      grid: { top: 8, right: 20, bottom: 8, left: 8, containLabel: true },
      xAxis: { type: 'value', ...valueAxis, axisLine: { show: true, lineStyle: { color: '#e2e8f0' } } },
      yAxis: {
        type: 'category',
        data: xValues,
        inverse: true,
        ...baseAxis,
        axisLine: { show: true, lineStyle: { color: '#e2e8f0' } },
      },
      series: [
        {
          type: 'bar',
          data: yValues,
          barMaxWidth: 20,
          itemStyle: { borderRadius: [0, 6, 6, 0], color: '#2563eb' },
        },
      ],
    }
  }

  if (spec.type === 'line' || spec.type === 'area') {
    return {
      color: PALETTE,
      textStyle: { fontFamily: FONT_FAMILY },
      tooltip: { trigger: 'axis', ...TOOLTIP_STYLE },
      grid: { top: 14, right: 16, bottom: 10, left: 8, containLabel: true },
      xAxis: { type: 'category', data: xValues, boundaryGap: false, ...baseAxis },
      yAxis: { type: 'value', ...valueAxis },
      series: [
        {
          type: 'line',
          data: yValues,
          smooth: 0.25,
          symbol: 'circle',
          symbolSize: 7,
          showSymbol: true,
          itemStyle: { color: '#2563eb', borderColor: '#ffffff', borderWidth: 2 },
          lineStyle: { width: 2.5, color: '#2563eb' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: spec.type === 'area' ? 'rgba(37,99,235,0.22)' : 'rgba(37,99,235,0.12)' },
                { offset: 1, color: 'rgba(37,99,235,0.01)' },
              ],
            },
          },
        },
      ],
    }
  }

  return {
    color: PALETTE,
    textStyle: { fontFamily: FONT_FAMILY },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...TOOLTIP_STYLE },
    grid: { top: 14, right: 16, bottom: 10, left: 8, containLabel: true },
    xAxis: { type: 'category', data: xValues, ...baseAxis },
    yAxis: { type: 'value', ...valueAxis },
    series: [
      {
        type: 'bar',
        data: yValues,
        barCategoryGap: spec.type === 'histogram' ? '8%' : '40%',
        barMaxWidth: spec.type === 'histogram' ? 60 : 32,
        itemStyle: { borderRadius: [6, 6, 0, 0], color: '#2563eb' },
      },
    ],
  }
}
