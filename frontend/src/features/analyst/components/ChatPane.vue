<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { ArrowUp, Check, FileSpreadsheet, Loader2, Paperclip, Pin } from 'lucide-vue-next'
import { useAnalystStore } from '../store'
import { useDatasetStore } from '@/features/datasets/store'
import { useReportStore } from '@/features/reports/store'

const analystStore = useAnalystStore()
const datasetStore = useDatasetStore()
const reportStore = useReportStore()

const prompt = ref('')
const showAttachMenu = ref(false)
const scrollArea = ref<HTMLDivElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

async function submitPrompt(text?: string) {
  const value = text ?? prompt.value
  if (!value.trim()) return
  prompt.value = ''
  await analystStore.sendPrompt(value)
}

function attachExisting(datasetId: string) {
  showAttachMenu.value = false
  if (datasetStore.activeDatasetId !== datasetId) {
    analystStore.startNewSession(datasetId)
  }
}

async function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  showAttachMenu.value = false
  try {
    const uploaded = await datasetStore.uploadFile(file)
    if (uploaded) {
      analystStore.startNewSession(uploaded.id)
    }
  } finally {
    target.value = ''
  }
}

watch(
  () => analystStore.activeSession?.messages.length,
  async () => {
    await nextTick()
    if (scrollArea.value) {
      scrollArea.value.scrollTop = scrollArea.value.scrollHeight
    }
  },
)
</script>

<template>
  <section class="flex h-full flex-col border-b border-border bg-surface lg:border-r lg:border-b-0">
    <div ref="scrollArea" class="flex-1 overflow-y-auto px-5 py-5">
      <div
        v-if="!analystStore.activeSession || analystStore.activeSession.messages.length === 0"
        class="flex h-full flex-col justify-center"
      >
        <div v-if="datasetStore.activeDataset" class="mx-auto w-full max-w-md space-y-4">
          <div class="flex items-center gap-2 text-[12px] font-medium text-muted">
            <FileSpreadsheet class="size-4 text-primary" />
            <span class="truncate text-ink">{{ datasetStore.activeDataset.name }}</span>
            <span class="tabular-nums">· {{ datasetStore.activeDataset.rowCount.toLocaleString() }} rows</span>
          </div>

          <div class="grid grid-cols-1 gap-2">
            <button
              v-for="suggestion in datasetStore.activeDataset.suggestedPrompts"
              :key="suggestion"
              type="button"
              class="cursor-pointer rounded-xl border border-border bg-canvas/50 px-3.5 py-2.5 text-left text-[13px] text-ink transition-colors hover:border-primary/50 hover:bg-primary-soft/40"
              @click="submitPrompt(suggestion)"
            >
              {{ suggestion }}
            </button>
          </div>
        </div>
      </div>

      <div v-else class="space-y-4">
        <div
          v-for="message in analystStore.activeSession.messages"
          :key="message.id"
          :class="message.role === 'user' ? 'flex justify-end' : 'flex justify-start'"
        >
          <div
            v-if="message.role === 'user'"
            class="max-w-[85%] rounded-2xl bg-ink px-4 py-2.5 text-[13.5px] text-surface"
          >
            {{ message.content }}
          </div>

          <div
            v-else
            :class="[
              'w-full rounded-xl border p-3.5 transition-colors',
              message.result ? 'cursor-pointer' : '',
              message.result && analystStore.activeSession.activeResultId === message.result.id
                ? 'border-primary/50 bg-primary-soft/20'
                : 'border-border bg-surface hover:border-border/80',
            ]"
            @click="message.result && analystStore.selectResult(message.result.id)"
          >
            <p class="text-[13.5px] leading-relaxed text-ink">{{ message.content }}</p>

            <div
              v-if="message.result"
              class="mt-3 flex flex-wrap items-center gap-2"
            >
              <div
                v-for="metric in message.result.metrics"
                :key="metric.label"
                class="rounded-lg border border-border bg-canvas px-2.5 py-1"
              >
                <span class="text-[11px] text-muted">{{ metric.label }}</span>
                <span class="ml-1.5 text-[12px] font-semibold text-ink tabular-nums">
                  {{ metric.value }}
                </span>
              </div>
            </div>

            <div
              v-if="message.result && datasetStore.activeDataset"
              class="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5"
            >
              <span class="text-[11px] font-medium text-success">Verified calculation</span>

              <button
                type="button"
                :class="[
                  'flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors',
                  reportStore.isPinned(message.result.id)
                    ? 'bg-primary-soft text-primary'
                    : 'text-muted hover:bg-canvas hover:text-ink',
                ]"
                @click.stop="reportStore.togglePin(message.result, datasetStore.activeDataset.name)"
              >
                <Pin class="size-3" />
                <span>{{ reportStore.isPinned(message.result.id) ? 'Pinned' : 'Pin' }}</span>
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="analystStore.isAnalyzing"
          class="flex items-center gap-2 text-[12.5px] text-muted"
        >
          <Loader2 class="size-3.5 animate-spin text-primary" />
          <span>{{ analystStore.analysisStage }}</span>
        </div>
      </div>
    </div>

    <form class="border-t border-border p-3.5" @submit.prevent="submitPrompt()">
      <div class="relative rounded-xl border border-border bg-canvas/50 focus-within:border-primary/60 focus-within:bg-surface">
        <textarea
          v-model="prompt"
          rows="2"
          placeholder="Ask about this dataset..."
          class="w-full resize-none bg-transparent px-3.5 pt-3 pb-1 text-[13.5px] text-ink placeholder:text-muted focus:outline-none"
          @keydown.enter.exact.prevent="submitPrompt()"
        />

        <div class="flex items-center justify-between px-2.5 pb-2">
          <div class="relative">
            <button
              type="button"
              class="flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[12px] text-muted transition-colors hover:bg-canvas hover:text-ink"
              @click="showAttachMenu = !showAttachMenu"
            >
              <Paperclip class="size-3.5" />
              <span class="max-w-[160px] truncate">
                {{ datasetStore.activeDataset?.name ?? 'Attach dataset' }}
              </span>
            </button>

            <div
              v-if="showAttachMenu"
              class="fixed inset-0 z-20"
              @click="showAttachMenu = false"
            />

            <div
              v-if="showAttachMenu"
              class="absolute bottom-9 left-0 z-30 w-64 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
            >
              <p class="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                Attach existing
              </p>
              <div class="max-h-44 space-y-0.5 overflow-y-auto">
                <button
                  v-for="ds in datasetStore.items"
                  :key="ds.id"
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-canvas"
                  @click="attachExisting(ds.id)"
                >
                  <span class="truncate text-ink">{{ ds.name }}</span>
                  <Check
                    v-if="ds.id === datasetStore.activeDatasetId"
                    class="size-3.5 shrink-0 text-primary"
                  />
                </button>
              </div>
              <div class="mt-1 border-t border-border pt-1">
                <button
                  type="button"
                  class="w-full cursor-pointer rounded-lg px-2 py-1.5 text-left text-[12.5px] font-medium text-primary hover:bg-primary-soft"
                  @click="fileInput?.click()"
                >
                  + Upload new file
                </button>
              </div>
            </div>

            <input
              ref="fileInput"
              type="file"
              accept=".csv,.xlsx,.xls"
              class="hidden"
              @change="handleFileChange"
            />
          </div>

          <button
            type="submit"
            :disabled="!prompt.trim() || analystStore.isAnalyzing || !datasetStore.activeDataset"
            class="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-primary text-surface transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send"
          >
            <ArrowUp class="size-4" />
          </button>
        </div>
      </div>
    </form>
  </section>
</template>
