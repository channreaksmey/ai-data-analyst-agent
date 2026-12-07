<script setup lang="ts">
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  Database,
  FileText,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  Trash2,
} from 'lucide-vue-next'
import fakersLogo from '@/assets/fakers-logo.png'
import { WORKSPACE_NAV_ITEMS, type NavKey } from '@/app/navigation'
import { useAnalystStore } from '@/features/analyst/store'
import { useDatasetStore } from '@/features/datasets/store'
import { useReportStore } from '@/features/reports/store'
import { useSettingsStore } from '@/features/settings/store'

const emit = defineEmits<{
  navigate: []
}>()

const route = useRoute()
const router = useRouter()
const analystStore = useAnalystStore()
const datasetStore = useDatasetStore()
const reportStore = useReportStore()
const settingsStore = useSettingsStore()

const navIcons: Record<NavKey, typeof Sparkles> = {
  workspace: Sparkles,
  datasets: Database,
  reports: FileText,
}

function handleNewAnalysis() {
  analystStore.startNewSession()
  router.push('/')
  emit('navigate')
}

function handleOpenSession(sessionId: string) {
  analystStore.openSession(sessionId)
  router.push('/')
  emit('navigate')
}

function datasetNameFor(datasetId: string): string {
  return datasetStore.getById(datasetId)?.name ?? 'Deleted dataset'
}
</script>

<template>
  <aside class="flex h-screen w-[240px] shrink-0 flex-col border-r border-border bg-surface">
    <div class="flex h-14 items-center gap-2.5 px-4">
      <img
        :src="fakersLogo"
        alt="AI Data Analyst"
        class="size-7 shrink-0 rounded-lg object-cover"
      />
      <span class="truncate text-[14px] font-semibold text-ink">AI Data Analyst</span>
    </div>

    <div class="px-3 pb-3">
      <button
        type="button"
        class="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-3 text-[13px] font-medium text-surface transition-colors hover:bg-primary-hover"
        @click="handleNewAnalysis"
      >
        <Plus class="size-4" />
        <span>New Analysis</span>
      </button>
    </div>

    <nav aria-label="Primary" class="space-y-0.5 px-2.5">
      <RouterLink
        v-for="item in WORKSPACE_NAV_ITEMS"
        :key="item.name"
        :to="item.path"
        @click="emit('navigate')"
        :class="[
          'flex h-9 items-center justify-between rounded-lg px-2.5 text-[13px] transition-colors',
          route.name === item.name
            ? 'bg-primary-soft font-medium text-primary'
            : 'text-muted hover:bg-canvas hover:text-ink',
        ]"
      >
        <span class="flex items-center gap-2.5">
          <component :is="navIcons[item.name]" class="size-4" />
          <span>{{ item.label }}</span>
        </span>
        <span
          v-if="item.name === 'reports' && reportStore.count > 0"
          class="rounded-full bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums"
        >
          {{ reportStore.count }}
        </span>
      </RouterLink>
    </nav>

    <div class="mt-5 flex min-h-0 flex-1 flex-col border-t border-border/70 px-2.5 pt-4">
      <p class="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
        Recent
      </p>

      <div v-if="analystStore.sessions.length === 0" class="px-2.5 text-[12px] text-muted/80">
        No sessions yet
      </div>

      <ul v-else class="flex-1 space-y-0.5 overflow-y-auto">
        <li
          v-for="session in analystStore.sessions"
          :key="session.id"
          class="group relative"
        >
          <button
            type="button"
            :class="[
              'flex w-full cursor-pointer flex-col rounded-lg px-2.5 py-2 pr-7 text-left transition-colors',
              route.name === 'workspace' && analystStore.activeSessionId === session.id
                ? 'bg-canvas text-ink'
                : 'text-muted hover:bg-canvas/70 hover:text-ink',
            ]"
            @click="handleOpenSession(session.id)"
          >
            <span class="flex items-center gap-1.5 truncate text-[12.5px] font-medium">
              <MessageSquare class="size-3.5 shrink-0 opacity-70" />
              <span class="truncate">{{ session.title }}</span>
            </span>
            <span class="mt-0.5 truncate pl-5 text-[11px] text-muted">
              {{ datasetNameFor(session.datasetId) }}
            </span>
          </button>

          <button
            type="button"
            aria-label="Delete session"
            class="absolute top-2.5 right-1.5 hidden cursor-pointer rounded p-1 text-muted hover:bg-border/60 hover:text-ink group-hover:block"
            @click.stop="analystStore.deleteSession(session.id)"
          >
            <Trash2 class="size-3.5" />
          </button>
        </li>
      </ul>
    </div>

    <div class="border-t border-border p-2.5">
      <RouterLink
        to="/settings"
        :class="[
          'flex h-9 items-center justify-between rounded-lg px-2.5 text-[12.5px] transition-colors',
          route.name === 'settings'
            ? 'bg-primary-soft font-medium text-primary'
            : 'text-muted hover:bg-canvas hover:text-ink',
        ]"
      >
        <span class="flex items-center gap-2 truncate">
          <span
            :class="[
              'size-2 shrink-0 rounded-full',
              settingsStore.isConnected ? 'bg-success' : 'bg-muted',
            ]"
          />
          <span class="truncate font-medium text-ink">{{ settingsStore.model }}</span>
        </span>
        <Settings class="size-4 shrink-0" />
      </RouterLink>
    </div>
  </aside>
</template>
