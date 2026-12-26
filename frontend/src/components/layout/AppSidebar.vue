<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  Database,
  FileText,
  LayoutGrid,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Trash2,
} from 'lucide-vue-next'
import fakersLogo from '@/assets/fakers-logo.png'
import { WORKSPACE_NAV_ITEMS, type NavKey } from '@/app/navigation'
import { useAnalystStore } from '@/features/analyst/store'
import { useDatasetStore } from '@/features/datasets/store'
import { useReportStore } from '@/features/reports/store'

const props = withDefaults(
  defineProps<{
    defaultExpanded?: boolean
    collapsible?: boolean
  }>(),
  {
    defaultExpanded: false,
    collapsible: true,
  },
)

const emit = defineEmits<{
  navigate: []
}>()

const route = useRoute()
const router = useRouter()
const analystStore = useAnalystStore()
const datasetStore = useDatasetStore()
const reportStore = useReportStore()

const isExpanded = ref(props.defaultExpanded)

const navIcons: Record<NavKey, typeof LayoutGrid> = {
  workspace: LayoutGrid,
  datasets: Database,
  reports: FileText,
}

function toggleExpanded() {
  if (!props.collapsible) return
  isExpanded.value = !isExpanded.value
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
  <aside
    :class="[
      'flex h-screen shrink-0 flex-col overflow-hidden border-r border-border bg-surface will-change-[width] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
      isExpanded ? 'w-[244px]' : 'w-[68px]',
    ]"
  >
    <div class="flex h-[60px] shrink-0 items-center px-[14px]">
      <button
        type="button"
        :title="isExpanded ? 'Collapse sidebar' : 'Expand sidebar'"
        class="flex w-full cursor-pointer items-center gap-3 overflow-hidden rounded-xl text-left transition-transform duration-150 active:scale-[0.98]"
        @click="toggleExpanded"
      >
        <img
          :src="fakersLogo"
          alt="AI Data Analyst"
          class="size-10 shrink-0 rounded-xl object-cover shadow-xs"
        />
        <span
          :class="[
            'whitespace-nowrap text-[14px] font-bold tracking-tight text-ink transition-all duration-200',
            isExpanded ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0',
          ]"
        >
          Workspace
        </span>
      </button>
    </div>

    <div class="px-[14px] pt-2 pb-3">
      <button
        type="button"
        :title="isExpanded ? undefined : 'New Analysis'"
        class="flex h-10 w-full cursor-pointer items-center overflow-hidden rounded-xl bg-primary text-[13px] font-semibold text-surface shadow-xs transition-colors duration-150 hover:bg-primary-hover active:scale-[0.98]"
        @click="handleNewAnalysis"
      >
        <span class="flex size-10 shrink-0 items-center justify-center">
          <Plus class="size-5" />
        </span>
        <span
          :class="[
            'whitespace-nowrap pr-3 transition-all duration-200',
            isExpanded ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0',
          ]"
        >
          New Analysis
        </span>
      </button>
    </div>

    <nav aria-label="Primary" class="space-y-1.5 px-[14px]">
      <RouterLink
        v-for="item in WORKSPACE_NAV_ITEMS"
        :key="item.name"
        :to="item.path"
        :title="isExpanded ? undefined : item.label"
        :class="[
          'group relative flex h-10 w-full items-center overflow-hidden rounded-xl text-[13px] transition-colors duration-150 active:scale-[0.98]',
          route.name === item.name
            ? 'bg-primary-soft font-semibold text-primary'
            : 'font-medium text-ink/70 hover:bg-canvas hover:text-ink',
        ]"
        @click="emit('navigate')"
      >
        <span class="flex size-10 shrink-0 items-center justify-center">
          <component
            :is="navIcons[item.name]"
            class="size-[19px] transition-transform duration-150 group-hover:scale-105"
          />
        </span>

        <span
          :class="[
            'flex flex-1 items-center justify-between pr-3 whitespace-nowrap transition-all duration-200',
            isExpanded ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0',
          ]"
        >
          <span>{{ item.label }}</span>
          <span
            v-if="item.name === 'reports' && reportStore.count > 0"
            class="rounded-full bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums"
          >
            {{ reportStore.count }}
          </span>
        </span>

        <span
          v-if="!isExpanded && item.name === 'reports' && reportStore.count > 0"
          class="absolute top-2 right-2 size-2 rounded-full bg-primary"
        />
      </RouterLink>
    </nav>

    <div
      :class="[
        'mt-5 flex min-h-0 flex-1 flex-col border-t border-border/70 px-3 pt-4 pb-3 transition-opacity duration-200',
        isExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none',
      ]"
    >
      <p class="px-2 pb-2 whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted">
        Recent
      </p>

      <div v-if="analystStore.sessions.length === 0" class="px-2 whitespace-nowrap text-[12px] text-muted/80">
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
              'flex w-full cursor-pointer flex-col rounded-lg px-2 py-2 pr-7 text-left transition-colors duration-150',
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

    <div
      v-if="props.collapsible"
      class="shrink-0 px-[14px] pb-4"
    >
      <button
        type="button"
        :title="isExpanded ? 'Collapse sidebar' : 'Expand sidebar'"
        :aria-label="isExpanded ? 'Collapse sidebar' : 'Expand sidebar'"
        class="flex h-10 w-full cursor-pointer items-center overflow-hidden rounded-xl text-[13px] font-medium text-ink/70 transition-colors duration-150 hover:bg-canvas hover:text-ink active:scale-[0.98]"
        @click="toggleExpanded"
      >
        <span class="flex size-10 shrink-0 items-center justify-center">
          <PanelLeftClose v-if="isExpanded" class="size-[19px]" />
          <PanelLeftOpen v-else class="size-[19px]" />
        </span>
        <span
          :class="[
            'whitespace-nowrap pr-3 transition-all duration-200',
            isExpanded ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0',
          ]"
        >
          Collapse
        </span>
      </button>
    </div>
  </aside>
</template>
