import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppShellLayout from './layouts/AppShellLayout.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: AppShellLayout,
    children: [
      {
        path: '',
        name: 'workspace',
        meta: { title: 'Workspace' },
        component: () => import('@/features/analyst/AnalystPage.vue'),
      },
      {
        path: 'datasets',
        name: 'datasets',
        meta: { title: 'Datasets' },
        component: () => import('@/features/datasets/DatasetsPage.vue'),
      },
      {
        path: 'reports',
        name: 'reports',
        meta: { title: 'Reports' },
        component: () => import('@/features/reports/ReportsPage.vue'),
      },
      {
        path: 'settings',
        name: 'settings',
        meta: { title: 'Settings' },
        component: () => import('@/features/settings/SettingsPage.vue'),
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})
