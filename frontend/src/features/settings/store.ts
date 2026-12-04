import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { USE_MOCK_API } from '@/services/http'

const STORAGE_KEY = 'ai-analyst:settings:v1'

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as { ollamaUrl?: string; model?: string }
  } catch {
    return null
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const saved = loadSaved()

  const ollamaUrl = ref(saved?.ollamaUrl || 'http://localhost:11434')
  const model = ref(saved?.model || 'llama3.1:8b')
  const availableModels = ['llama3.1:8b', 'qwen2.5:14b', 'mistral:7b', 'deepseek-r1:8b']
  const isConnected = ref(true)
  const isTesting = ref(false)
  const statusMessage = ref('')

  watch([ollamaUrl, model], () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ollamaUrl: ollamaUrl.value, model: model.value }),
      )
    } catch {
      // Ignore storage quota errors
    }
  })

  async function testConnection() {
    isTesting.value = true
    statusMessage.value = ''

    try {
      const parsed = new URL(ollamaUrl.value)
      if (!parsed.protocol.startsWith('http')) {
        throw new Error('Invalid URL protocol')
      }

      if (USE_MOCK_API) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        isConnected.value = true
        statusMessage.value = 'Mock mode active'
        return
      }

      const response = await fetch(`${ollamaUrl.value.replace(/\/$/, '')}/api/tags`)
      isConnected.value = response.ok
      statusMessage.value = response.ok ? 'Connected' : `HTTP ${response.status}`
    } catch {
      isConnected.value = false
      statusMessage.value = 'Unable to reach endpoint'
    } finally {
      isTesting.value = false
    }
  }

  return {
    ollamaUrl,
    model,
    availableModels,
    isConnected,
    isTesting,
    statusMessage,
    testConnection,
  }
})
