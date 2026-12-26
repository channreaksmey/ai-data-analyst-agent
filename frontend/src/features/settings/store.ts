import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { USE_MOCK_API, request } from '@/services/http'

const STORAGE_KEY = 'ai-analyst:model:v1'
const DEFAULT_MODELS = ['llama3.1:8b', 'qwen2.5:14b', 'mistral:7b', 'deepseek-r1:8b']

interface ModelsResponse {
  models: string[]
  connected?: boolean
}

export const useSettingsStore = defineStore('settings', () => {
  const availableModels = ref<string[]>([...DEFAULT_MODELS])
  const savedModel = localStorage.getItem(STORAGE_KEY)
  const model = ref(
    savedModel && DEFAULT_MODELS.includes(savedModel) ? savedModel : DEFAULT_MODELS[0],
  )
  const isConnected = ref(true)
  let loaded = false

  watch(model, (next) => {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore storage quota errors
    }
  })

  async function loadModels() {
    if (loaded || USE_MOCK_API) return
    loaded = true
    try {
      const response = await request<ModelsResponse>('/models')
      if (Array.isArray(response.models) && response.models.length > 0) {
        availableModels.value = response.models
        if (!response.models.includes(model.value)) {
          model.value = response.models[0]
        }
      }
      isConnected.value = response.connected ?? true
    } catch {
      isConnected.value = false
    }
  }

  return {
    model,
    availableModels,
    isConnected,
    loadModels,
  }
})
