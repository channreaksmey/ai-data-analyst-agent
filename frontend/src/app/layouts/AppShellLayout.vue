<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import { X } from 'lucide-vue-next'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import { useDatasetStore } from '@/features/datasets/store'

const datasetStore = useDatasetStore()
const isMobileSidebarOpen = ref(false)
</script>

<template>
  <div class="flex h-screen overflow-hidden bg-canvas">
    <div class="hidden md:block">
      <AppSidebar />
    </div>

    <div
      v-if="isMobileSidebarOpen"
      class="fixed inset-0 z-40 flex md:hidden"
    >
      <div class="fixed inset-0 bg-ink/30" @click="isMobileSidebarOpen = false" />
      <div class="relative z-10">
        <AppSidebar @navigate="isMobileSidebarOpen = false" />
      </div>
    </div>

    <div class="flex min-w-0 flex-1 flex-col overflow-hidden">
      <AppTopbar @toggle-sidebar="isMobileSidebarOpen = !isMobileSidebarOpen" />

      <div
        v-if="datasetStore.uploadError"
        role="alert"
        class="flex items-center justify-between border-b border-red-200 bg-red-50 px-5 py-2.5 text-[12.5px] text-red-700"
      >
        <span>{{ datasetStore.uploadError }}</span>
        <button
          type="button"
          aria-label="Dismiss error"
          class="cursor-pointer rounded p-0.5 hover:bg-red-100"
          @click="datasetStore.clearUploadError()"
        >
          <X class="size-4" />
        </button>
      </div>

      <main class="min-h-0 flex-1 overflow-hidden">
        <RouterView />
      </main>
    </div>
  </div>
</template>
