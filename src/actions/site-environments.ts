import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'
import type { Pagination } from './departments'

export type EnvironmentKind = 'production' | 'preview'

export type DeploymentState =
  | 'triggered'
  | 'queued'
  | 'building'
  | 'ready'
  | 'error'
  | 'canceled'
  | 'unknown'

export const ACTIVE_DEPLOYMENT_STATES: DeploymentState[] = ['triggered', 'queued', 'building']

export type DeployGateReason =
  | 'no_preview_environment'
  | 'no_successful_preview'
  | 'preview_in_progress'
  | 'content_changed_since_preview'
  | 'review_confirmation_required'
  | 'deploy_in_progress'
  | 'deploy_hook_not_configured'
  | 'environment_inactive'

export interface SiteDeploymentResponse {
  id: string
  siteId: string
  environmentId: string
  environmentName?: string
  environmentKind?: EnvironmentKind
  triggeredByUserId: number
  triggeredByName?: string
  state: DeploymentState
  vercelDeploymentId?: string
  vercelUrl?: string
  inspectorUrl?: string
  contentVersion: number
  reviewConfirmed: boolean
  overridden: boolean
  overrideReason?: string
  errorMessage?: string
  createdAt: string
  finishedAt?: string
}

export interface SiteEnvironmentResponse {
  id: string
  siteId: string
  name: string
  key: string
  kind: EnvironmentKind
  url: string
  vercelProjectId: string
  vercelTeamId: string
  gitBranch: string
  deployHookConfigured: boolean
  deployHookHint?: string
  requiresReview: boolean
  isActive: boolean
  sortOrder: number
  lastDeployment?: SiteDeploymentResponse
  /** First content change that is not built yet. */
  pendingSince?: string
  /** When the next automatic build starts. */
  buildDueAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateSiteEnvironmentRequest {
  name: string
  key: string
  kind: EnvironmentKind
  url?: string
  vercelProjectId?: string
  vercelTeamId?: string
  gitBranch?: string
  deployHookUrl?: string
  requiresReview?: boolean
  isActive?: boolean
  sortOrder?: number
  /** Start with the content of this environment; empty starts with the draft. */
  copyFromEnvironmentId?: string
}

export interface UpdateSiteEnvironmentRequest {
  name?: string
  key?: string
  kind?: EnvironmentKind
  url?: string
  vercelProjectId?: string
  vercelTeamId?: string
  gitBranch?: string
  /** Empty keeps the stored hook. */
  deployHookUrl?: string
  clearDeployHook?: boolean
  requiresReview?: boolean
  isActive?: boolean
  sortOrder?: number
}

export interface SiteEnvironmentSummary {
  id: string
  name: string
  key: string
  url: string
}

export interface DeployCheckResponse {
  allowed: boolean
  reason?: DeployGateReason
  requiresReview: boolean
  contentVersion: number
  contentUpdatedAt?: string
  latestPreview?: SiteDeploymentResponse
  previewEnvironments: SiteEnvironmentSummary[]
}

export interface DeployRequest {
  reviewConfirmed?: boolean
  override?: boolean
  overrideReason?: string
}

export interface SiteDeploymentFilters {
  environmentId?: string
  page?: number
  pageSize?: number
}

export interface SiteDeploymentListResponse {
  data: SiteDeploymentResponse[]
  pagination: Pagination
}

export const siteEnvironmentActions = {
  list: async (siteId: string) => {
    const response = await axiosInstance.get<SiteEnvironmentResponse[]>(
      API_ENDPOINTS.SITE_ENVIRONMENTS.BASE(siteId)
    )
    return response.data
  },

  create: async (siteId: string, data: CreateSiteEnvironmentRequest) => {
    const response = await axiosInstance.post<SiteEnvironmentResponse>(
      API_ENDPOINTS.SITE_ENVIRONMENTS.BASE(siteId),
      data
    )
    return response.data
  },

  update: async (siteId: string, envId: string, data: UpdateSiteEnvironmentRequest) => {
    const response = await axiosInstance.put<SiteEnvironmentResponse>(
      API_ENDPOINTS.SITE_ENVIRONMENTS.BY_ID(siteId, envId),
      data
    )
    return response.data
  },

  delete: async (siteId: string, envId: string) => {
    await axiosInstance.delete(API_ENDPOINTS.SITE_ENVIRONMENTS.BY_ID(siteId, envId))
  },

  deployCheck: async (siteId: string, envId: string) => {
    const response = await axiosInstance.get<DeployCheckResponse>(
      API_ENDPOINTS.SITE_ENVIRONMENTS.DEPLOY_CHECK(siteId, envId)
    )
    return response.data
  },

  deploy: async (siteId: string, envId: string, data: DeployRequest) => {
    const response = await axiosInstance.post<SiteDeploymentResponse>(
      API_ENDPOINTS.SITE_ENVIRONMENTS.DEPLOY(siteId, envId),
      data
    )
    return response.data
  },

  listDeployments: async (siteId: string, filters?: SiteDeploymentFilters) => {
    const response = await axiosInstance.get<SiteDeploymentListResponse>(
      API_ENDPOINTS.SITE_DEPLOYMENTS.BASE(siteId),
      { params: filters }
    )
    return response.data
  },
}
