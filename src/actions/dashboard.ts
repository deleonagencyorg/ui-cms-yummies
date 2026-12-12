import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'
import type { DeploymentState, EnvironmentKind } from './site-environments'

export type DashboardDays = 7 | 30 | 90

export interface DashboardDay {
  /** YYYY-MM-DD in the user's time zone. */
  date: string
  changes: number
  buildsReady: number
  buildsFailed: number
  buildsOther: number
}

export interface DashboardEnvironment {
  id: string
  name: string
  kind: EnvironmentKind
  url?: string
  isActive: boolean
  requiresReview: boolean
  lastBuildState?: DeploymentState
  lastBuildAt?: string
  buildDueAt?: string
  /** Items with changes that it does not show. Only for sites with content per environment. */
  pending?: number
  /** The content changed after its last finished build. */
  outdated: boolean
}

export interface DashboardSite {
  id: string
  name: string
  domain: string
  status: 'active' | 'inactive' | 'maintenance'
  contentPerEnvironment: boolean
  contentUpdatedAt?: string
  items: number
  files: number
  storageBytes: number
  changes: number
  trend: number[]
  environments: DashboardEnvironment[]
}

export interface DashboardActivity {
  /** Empty for content shared by all sites. */
  siteId?: string
  itemType: string
  title: string
  action: 'created' | 'updated' | 'deleted'
  userName?: string
  createdAt: string
}

export interface DashboardResponse {
  days: DashboardDays
  from: string
  /** Since when changes are recorded; older ones are estimated from the items' dates. */
  trackedSince?: string
  totals: {
    sites: number
    items: number
    files: number
    storageBytes: number
    changes: number
    changesPrevious: number
    builds: number
    buildsReady: number
    buildsFailed: number
    averageBuildSeconds: number
  }
  byDay: DashboardDay[]
  byType: { type: string; count: number }[]
  sites: DashboardSite[]
  activity: DashboardActivity[]
}

export const dashboardActions = {
  get: async (days: DashboardDays): Promise<DashboardResponse> => {
    const { data } = await axiosInstance.get<DashboardResponse>(API_ENDPOINTS.DASHBOARD, {
      params: { days, utcOffset: -new Date().getTimezoneOffset() },
    })
    return data
  },
}
