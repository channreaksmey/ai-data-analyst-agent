<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  BarChart2,
  Check,
  ChevronDown,
  Copy,
  Loader2,
  Pin,
  Search,
  Send,
  Sparkles,
} from 'lucide-vue-next'
import { useAnalystStore } from '../store'
import { useDatasetStore } from '@/features/datasets/store'
import { useReportStore } from '@/features/reports/store'
import { useSettingsStore } from '@/features/settings/store'

const analystStore = useAnalystStore()
const datasetStore = useDatasetStore()
const reportStore = useReportStore()
const settingsStore = useSettingsStore()

const prompt = ref('')
const showModelMenu = ref(false)
const copiedMessageId = ref<string | null>(null)
const scrollArea = ref<HTMLDivElement | null>(null)

const followUpQuestions = computed(() => {
  const dataset = datasetStore.activeDataset
  if (!dataset) return []
  const asked = new Set(
    (analystStore.activeSession?.messages ?? [])
      .filter((m) => m.role === 'user')
      .map((m) => m.content.toLowerCase()),
  )
  const remaining = dataset.suggestedPrompts.filter((q) => !asked.has(q.toLowerCase()))
  return (remaining.length > 0 ? remaining : dataset.suggestedPrompts).slice(0, 3)
})

async function submitPrompt(text?: string) {
  const value = text ?? prompt.value
  if (!value.trim()) return
  prompt.value = ''
  await analystStore.sendPrompt(value)
}

function selectModel(modelName: string) {
  settingsStore.model = modelName
  showModelMenu.value = false
}

async function copyText(messageId: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedMessageId.value = messageId
    setTimeout(() => {
      if (copiedMessageId.value === messageId) copiedMessageId.value = null
    }, 1500)
  } catch {
    // Ignore clipboard permission errors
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
  <section class="flex h-full flex-col border-b border-border bg-surface lg:border-b-0">
    <div class="shrink-0 px-6 pt-5 pb-2">
      <h2 class="text-[17px] font-bold tracking-tight text-ink">Ask AI</h2>
    </div>

    <div ref="scrollArea" class="flex-1 overflow-y-auto px-6 py-3">
      <div
        v-if="analystStore.activeSession && analystStore.activeSession.messages.length > 0"
        class="space-y-4"
      >
        <div
          v-for="message in analystStore.activeSession.messages"
          :key="message.id"
          :class="message.role === 'user' ? 'flex justify-end' : 'flex justify-start'"
        >
          <div
            v-if="message.role === 'user'"
            class="max-w-[85%] rounded-2xl bg-primary-soft px-4 py-2.5 text-[13.5px] font-medium text-ink"
          >
            {{ message.content }}
          </div>

          <div
            v-else
            class="w-full rounded-2xl bg-canvas/80 p-4"
          >
            <div class="flex items-start gap-2.5">
              <Sparkles class="mt-0.5 size-4 shrink-0 text-primary" />
              <div class="min-w-0 flex-1 space-y-2.5">
                <p class="text-[13.5px] leading-relaxed text-ink">
                  {{ message.content }}
                </p>

                <div
                  v-if="message.result"
                  class="flex flex-col items-start gap-1.5 pt-0.5"
                >
                  <button
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-primary transition-opacity hover:opacity-80"
                    @click="analystStore.selectResult(message.result.id)"
                  >
                    <BarChart2 class="size-3.5 shrink-0" />
                    <span>{{ message.result.chart.title }}</span>
                  </button>

                  <button
                    v-if="datasetStore.activeDataset && datasetStore.activeDataset.overviewCharts[0] && datasetStore.activeDataset.overviewCharts[0].title !== message.result.chart.title"
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-primary transition-opacity hover:opacity-80"
                    @click="analystStore.highlightOverviewChart(datasetStore.activeDataset.overviewCharts[0].id)"
                  >
                    <BarChart2 class="size-3.5 shrink-0" />
                    <span>{{ datasetStore.activeDataset.overviewCharts[0].title }}</span>
                  </button>
                </div>

                <div class="flex items-center gap-3 pt-1.5 text-muted">
                  <button
                    type="button"
                    aria-label="Copy answer"
                    class="inline-flex cursor-pointer items-center gap-1 text-[12px] transition-colors hover:text-ink"
                    @click="copyText(message.id, message.content)"
                  >
                    <Check v-if="copiedMessageId === message.id" class="size-3.5 text-success" />
                    <Copy v-else class="size-3.5" />
                    <span v-if="copiedMessageId === message.id" class="text-success">Copied</span>
                  </button>

                  <span class="h-3.5 w-px bg-border" />

                  <button
                    v-if="message.result && datasetStore.activeDataset"
                    type="button"
                    :class="[
                      'inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium transition-colors',
                      reportStore.isPinned(message.result.id)
                        ? 'text-primary'
                        : 'text-muted hover:text-ink',
                    ]"
                    @click="reportStore.togglePin(message.result, datasetStore.activeDataset.name)"
                  >
                    <Pin class="size-3.5" />
                    <span>{{ reportStore.isPinned(message.result.id) ? 'Pinned' : 'Pin' }}</span>
                  </button>
                </div>
              </div>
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

      <div
        v-if="followUpQuestions.length > 0"
        :class="[
          'space-y-2.5',
          analystStore.activeSession && analystStore.activeSession.messages.length > 0
            ? 'mt-6 border-t border-border/70 pt-5'
            : 'mt-4',
        ]"
      >
        <p class="text-[13px] font-bold text-ink">
          {{ analystStore.activeSession && analystStore.activeSession.messages.length > 0 ? 'Follow-up questions' : 'Suggested questions' }}
        </p>

        <div class="space-y-2">
          <button
            v-for="question in followUpQuestions"
            :key="question"
            type="button"
            class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-left text-[13px] text-ink transition-all duration-150 hover:border-primary/50 hover:bg-primary-soft/30 active:scale-[0.99]"
            @click="submitPrompt(question)"
          >
            <Search class="size-3.5 shrink-0 text-muted" />
            <span class="truncate">{{ question }}</span>
          </button>
        </div>
      </div>
    </div>

    <form class="p-4 pt-2" @submit.prevent="submitPrompt()">
      <div class="relative rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus-within:border-primary/60">
        <textarea
          v-model="prompt"
          rows="2"
          placeholder="Ask about your data..."
          class="w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[13.5px] text-ink placeholder:text-muted focus:outline-none"
          @keydown.enter.exact.prevent="submitPrompt()"
        />

        <div class="flex items-center justify-between px-3 pb-3">
          <div class="relative">
            <button
              type="button"
              class="flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-canvas px-2.5 text-[12.5px] font-medium text-ink transition-colors hover:bg-border/50"
              @click="showModelMenu = !showModelMenu"
            >
              <span
                :class="[
                  'size-2 shrink-0 rounded-full',
                  settingsStore.isConnected ? 'bg-success' : 'bg-muted',
                ]"
              />
              <span class="max-w-[130px] truncate">{{ settingsStore.model }}</span>
              <ChevronDown class="size-3.5 text-muted" />
            </button>

            <div
              v-if="showModelMenu"
              class="fixed inset-0 z-20"
              @click="showModelMenu = false"
            />

            <div
              v-if="showModelMenu"
              class="absolute bottom-10 left-0 z-30 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
            >
              <p class="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                Local model
              </p>
              <div class="space-y-0.5">
                <button
                  v-for="modelName in settingsStore.availableModels"
                  :key="modelName"
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-canvas"
                  @click="selectModel(modelName)"
                >
                  <span class="truncate text-ink">{{ modelName }}</span>
                  <Check
                    v-if="modelName === settingsStore.model"
                    class="size-3.5 shrink-0 text-primary"
                  />
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            :disabled="!prompt.trim() || analystStore.isAnalyzing || !datasetStore.activeDataset"
            class="flex size-9 cursor-pointer items-center justify-center rounded-xl bg-primary text-surface shadow-xs transition-all duration-150 hover:bg-primary-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send"
          >
            <Send class="size-4" />
          </button>
        </div>
      </div>
    </form>
  </section>
</template>
