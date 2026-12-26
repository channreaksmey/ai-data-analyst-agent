<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import type { ChartSpec } from './types'
import { buildChartOption } from './chartOption'

const props = defineProps<{
  spec: ChartSpec
  height?: string
}>()

const container = ref<HTMLDivElement | null>(null)
let instance: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null
let resizeTimer: number | null = null

function renderChart() {
  if (!container.value) return
  if (props.spec.data.length === 0) {
    instance?.clear()
    return
  }
  if (!instance) {
    instance = echarts.init(container.value)
  }
  instance.setOption(buildChartOption(props.spec), true)
}

function scheduleResize() {
  if (resizeTimer !== null) {
    window.clearTimeout(resizeTimer)
  }
  resizeTimer = window.setTimeout(() => {
    instance?.resize({ animation: { duration: 180 } })
    resizeTimer = null
  }, 80)
}

function exportPng() {
  if (!instance || props.spec.data.length === 0) return
  const dataUrl = instance.getDataURL({
    type: 'png',
    pixelRatio: 2,
    backgroundColor: '#ffffff',
  })
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = `${props.spec.title.toLowerCase().replace(/\s+/g, '-')}.png`
  link.click()
}

defineExpose({ exportPng })

onMounted(() => {
  if (!container.value) return
  renderChart()

  resizeObserver = new ResizeObserver(scheduleResize)
  resizeObserver.observe(container.value)
})

watch(() => props.spec, renderChart, { deep: true })

onBeforeUnmount(() => {
  if (resizeTimer !== null) {
    window.clearTimeout(resizeTimer)
  }
  resizeObserver?.disconnect()
  instance?.dispose()
})
</script>

<template>
  <div
    v-if="spec.data.length === 0"
    class="flex items-center justify-center text-[12.5px] text-muted"
    :style="{ height: height ?? '320px' }"
  >
    No data to plot
  </div>
  <div v-else ref="container" class="w-full" :style="{ height: height ?? '320px' }" />
</template>
