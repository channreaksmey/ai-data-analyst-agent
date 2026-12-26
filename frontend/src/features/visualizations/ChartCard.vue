<script setup lang="ts">
import { ref } from 'vue'
import { Check, Download, Maximize2, Minimize2, MoreHorizontal, Pin, Trash2 } from 'lucide-vue-next'
import ChartRenderer from './ChartRenderer.vue'
import type { ChartSpec, ChartType } from './types'

const props = defineProps<{
  spec: ChartSpec
  height?: string
  pinned?: boolean
  showPin?: boolean
  removable?: boolean
  highlighted?: boolean
  canResizeWidth?: boolean
  isWide?: boolean
}>()

const emit = defineEmits<{
  changeType: [type: ChartType]
  togglePin: []
  toggleWide: []
  remove: []
}>()

const chartRef = ref<InstanceType<typeof ChartRenderer> | null>(null)
const isMenuOpen = ref(false)

const chartTypeLabels: Record<ChartType, string> = {
  bar: 'Bar chart',
  horizontal_bar: 'Horizontal bar',
  line: 'Line chart',
  area: 'Area chart',
  pie: 'Donut chart',
  scatter: 'Scatter plot',
  histogram: 'Histogram',
}

function selectType(type: ChartType) {
  emit('changeType', type)
  isMenuOpen.value = false
}

function handlePin() {
  emit('togglePin')
  isMenuOpen.value = false
}

function handleExport() {
  chartRef.value?.exportPng()
  isMenuOpen.value = false
}

function handleToggleWide() {
  emit('toggleWide')
  isMenuOpen.value = false
}

function handleRemove() {
  emit('remove')
  isMenuOpen.value = false
}
</script>

<template>
  <article
    :class="[
      'rounded-2xl border bg-surface p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200',
      props.highlighted
        ? 'border-primary ring-2 ring-primary/15'
        : 'border-border hover:border-subtle',
    ]"
  >
    <div class="mb-3 flex items-center justify-between gap-3">
      <h2 class="truncate text-[15px] font-bold tracking-tight text-ink">
        {{ props.spec.title }}
      </h2>

      <div class="relative shrink-0">
        <button
          type="button"
          aria-label="Chart options"
          class="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
          @click="isMenuOpen = !isMenuOpen"
        >
          <MoreHorizontal class="size-4" />
        </button>

        <div
          v-if="isMenuOpen"
          class="fixed inset-0 z-20"
          @click="isMenuOpen = false"
        />

        <div
          v-if="isMenuOpen"
          class="absolute top-8 right-0 z-30 w-44 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
        >
          <template v-if="props.spec.allowedTypes.length > 1">
            <p class="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
              Chart type
            </p>
            <button
              v-for="chartType in props.spec.allowedTypes"
              :key="chartType"
              type="button"
              class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12.5px] text-ink hover:bg-canvas"
              @click="selectType(chartType)"
            >
              <span>{{ chartTypeLabels[chartType] }}</span>
              <Check
                v-if="props.spec.type === chartType"
                class="size-3.5 text-primary"
              />
            </button>
            <div class="my-1 border-t border-border" />
          </template>

          <button
            v-if="props.canResizeWidth"
            type="button"
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] text-ink hover:bg-canvas"
            @click="handleToggleWide"
          >
            <Minimize2 v-if="props.isWide" class="size-3.5 text-muted" />
            <Maximize2 v-else class="size-3.5 text-muted" />
            <span>{{ props.isWide ? 'Half width' : 'Full width' }}</span>
          </button>

          <button
            v-if="props.showPin"
            type="button"
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] text-ink hover:bg-canvas"
            @click="handlePin"
          >
            <Pin class="size-3.5 text-muted" />
            <span>{{ props.pinned ? 'Unpin from report' : 'Pin to report' }}</span>
          </button>

          <button
            type="button"
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] text-ink hover:bg-canvas"
            @click="handleExport"
          >
            <Download class="size-3.5 text-muted" />
            <span>Download PNG</span>
          </button>

          <button
            v-if="props.removable"
            type="button"
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] text-red-600 hover:bg-red-50"
            @click="handleRemove"
          >
            <Trash2 class="size-3.5" />
            <span>Remove</span>
          </button>
        </div>
      </div>
    </div>

    <ChartRenderer ref="chartRef" :spec="props.spec" :height="props.height ?? '240px'" />
  </article>
</template>
