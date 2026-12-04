export type NavKey = 'workspace' | 'datasets' | 'reports'

export interface NavItem {
  name: NavKey
  label: string
  path: string
}

export const WORKSPACE_NAV_ITEMS: NavItem[] = [
  { name: 'workspace', label: 'Workspace', path: '/' },
  { name: 'datasets', label: 'Datasets', path: '/datasets' },
  { name: 'reports', label: 'Reports', path: '/reports' },
]
