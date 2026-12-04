<script setup lang="ts">
import { ref } from 'vue'
import { Download, Pin, Trash2 } from 'lucide-vue-next'
import ChartRenderer from './ChartRenderer.vue'
import type { ChartSpec, ChartType } from './types'

const props = defineProps<{
  spec: ChartSpec
  height?: string
  pinned?: boolean
  showPin?: boolean
  removable?: boolean
}>()

const emit = defineEmits<{
  changeType: [type: ChartType]
  togglePin: []
  remove: []
}>()

const chartRef = ref<InstanceType<typeof ChartRenderer> | null>(null)

const chartTypeLabels: Record<ChartType, string> = {
  bar: 'Bar',
  horizontal_bar: 'H-Bar',
  line: 'Line',
  area: 'Area',
  pie: 'Donut',
  scatter: 'Scatter',
  histogram: 'Histogram',
}
</script>

<template>
  <article class="rounded-xl border border-border bg-surface p-4">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="truncate text-[13.5px] font-semibold text-ink">{{ props.spec.title }}</h2>

      <div class="flex items-center gap-1.5">
        <div
          v-if="props.spec.allowedTypes.length > 1"
          class="flex items-center gap-0.5 rounded-lg bg-canvas p-0.5"
        >
          <button
            v-for="chartType in props.spec.allowedTypes"
            :key="chartType"
            type="button"
            :class="[
              'cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors',
              props.spec.type === chartType
                ? 'bg-surface text-ink shadow-xs'
                : 'text-muted hover:text-ink',
            ]"
            @click="emit('changeType', chartType)"
          >
            {{ chartTypeLabels[chartType] }}
          </button>
        </div>

        <button
          v-if="props.showPin"
          type="button"
          :aria-label="props.pinned ? 'Unpin chart' : 'Pin chart'"
          :class="[
            'flex size-7 cursor-pointer items-center justify-center rounded-lg border transition-colors',
            props.pinned
              ? 'border-primary/40 bg-primary-soft text-primary'
              : 'border-border bg-surface text-muted hover:bg-canvas hover:text-ink',
          ]"
          @click="emit('togglePin')"
        >
          <Pin class="size-3.5" />
        </button>

        <button
          type="button"
          aria-label="Download PNG"
          class="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-canvas hover:text-ink"
          @click="chartRef?.exportPng()"
        >
          <Download class="size-3.5" />
        </button>

        <button
          v-if="props.removable"
          type="button"
          aria-label="Remove chart"
          class="flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-canvas hover:text-ink"
          @click="emit('remove')"
        >
          <Trash2 class="size-3.5" />
        </button>
      </div>
    </div>

    <ChartRenderer ref="chartRef" :spec="props.spec" :height="props.height ?? '260px'" />
  </article>
</template>
