<script setup lang="ts">
import { ref } from 'vue'
import { Upload } from 'lucide-vue-next'

const emit = defineEmits<{
  fileSelected: [file: File]
}>()

const isDragging = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

function openPicker() {
  fileInput.value?.click()
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    emit('fileSelected', file)
    target.value = ''
  }
}

function handleDrop(event: DragEvent) {
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file) {
    emit('fileSelected', file)
  }
}
</script>

<template>
  <div
    role="button"
    tabindex="0"
    :class="[
      'flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-9 text-center transition-colors',
      isDragging
        ? 'border-primary bg-primary-soft/60'
        : 'border-border bg-surface hover:border-primary/60 hover:bg-canvas/50',
    ]"
    @click="openPicker"
    @keydown.enter.prevent="openPicker"
    @keydown.space.prevent="openPicker"
    @dragover.prevent="isDragging = true"
    @dragleave.prevent="isDragging = false"
    @drop.prevent="handleDrop"
  >
    <input
      ref="fileInput"
      type="file"
      accept=".csv,.xlsx,.xls"
      class="hidden"
      @change="handleFileChange"
    />
    <div class="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
      <Upload class="size-5" />
    </div>
    <p class="mt-3 text-[14px] font-semibold text-ink">Drop CSV or XLSX file</p>
    <p class="mt-1 text-[12px] text-muted">Click to browse · Up to 20 MB</p>
  </div>
</template>
