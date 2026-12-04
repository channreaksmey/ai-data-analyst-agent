<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { useSettingsStore } from './store'

const settingsStore = useSettingsStore()
</script>

<template>
  <div class="h-full overflow-y-auto p-6">
    <div class="mx-auto max-w-xl space-y-6">
      <h1 class="text-[20px] font-semibold text-ink">Settings</h1>

      <div class="space-y-4 rounded-xl border border-border bg-surface p-5">
        <div class="space-y-1.5">
          <label for="ollama-url" class="block text-[12.5px] font-medium text-ink">
            Ollama Endpoint
          </label>
          <input
            id="ollama-url"
            v-model="settingsStore.ollamaUrl"
            type="url"
            class="h-9 w-full rounded-lg border border-border bg-canvas/50 px-3 text-[13px] text-ink focus:border-primary focus:bg-surface focus:outline-none"
          />
        </div>

        <div class="space-y-1.5">
          <label for="ollama-model" class="block text-[12.5px] font-medium text-ink">
            Local Model
          </label>
          <select
            id="ollama-model"
            v-model="settingsStore.model"
            class="h-9 w-full rounded-lg border border-border bg-canvas/50 px-3 text-[13px] text-ink focus:border-primary focus:bg-surface focus:outline-none"
          >
            <option
              v-for="modelName in settingsStore.availableModels"
              :key="modelName"
              :value="modelName"
            >
              {{ modelName }}
            </option>
          </select>
        </div>

        <div class="flex items-center justify-between border-t border-border pt-4 text-[12.5px]">
          <div class="flex items-center gap-2">
            <span
              :class="[
                'size-2 rounded-full',
                settingsStore.isConnected ? 'bg-success' : 'bg-red-500',
              ]"
            />
            <span :class="settingsStore.isConnected ? 'font-medium text-success' : 'font-medium text-red-600'">
              {{ settingsStore.statusMessage || (settingsStore.isConnected ? 'Connected' : 'Disconnected') }}
            </span>
          </div>

          <button
            type="button"
            :disabled="settingsStore.isTesting"
            class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-[12px] font-medium text-ink transition-colors hover:bg-canvas disabled:opacity-50"
            @click="settingsStore.testConnection()"
          >
            <Loader2 v-if="settingsStore.isTesting" class="size-3.5 animate-spin" />
            <span>Test connection</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
