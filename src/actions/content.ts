import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'

/** One version of one content item. */
export interface ContentItem {
  type: string
  key: string
  version: number
}

export interface ContentStatus {
  type: string
  key: string
  title: string
  latest: number
  updatedAt: string
  updatedBy?: string
  /** Version each environment shows, by environment ID. Missing = not there. */
  environments: Record<string, number>
}

export interface ContentChange extends ContentStatus {
  /** Version the environment shows now; 0 when it does not have the item. */
  current: number
  /** Newest version that can be sent now; 0 when none can. */
  ready: number
  reason?: ReviewReason
}

export type ReviewReason = 'no_preview_environment' | 'not_on_preview' | 'preview_not_built'

export interface ContentVersionInfo {
  number: number
  title: string
  createdAt: string
  createdBy?: string
  changes: string[]
  environments: string[]
  /** Why production would refuse this version. */
  review?: ReviewReason
}

export interface ContentDeployRequest {
  items: ContentItem[]
  environmentIds: string[]
  related?: 'include' | 'skip'
  override?: boolean
  overrideReason?: string
}

export interface ContentIssue extends ContentItem {
  title: string
  environmentId: string
  environmentName: string
  reason?: ReviewReason
}

export interface MediaUse {
  type: string
  key: string
  title: string
  site?: string
  draft: boolean
  environments: string[]
}

export const contentActions = {
  setPerEnvironment: async (siteId: string, enabled: boolean) => {
    await axiosInstance.put(API_ENDPOINTS.SITE_CONTENT.PER_ENVIRONMENT(siteId), { enabled })
  },

  status: async (siteId: string, type?: string, keys?: string[]) => {
    const response = await axiosInstance.get<{ data: ContentStatus[] }>(API_ENDPOINTS.SITE_CONTENT.STATUS(siteId), {
      params: { type, keys: keys?.join(',') },
    })
    return response.data.data
  },

  changes: async (siteId: string, environmentId: string) => {
    const response = await axiosInstance.get<{ data: ContentChange[] }>(API_ENDPOINTS.SITE_CONTENT.CHANGES(siteId), {
      params: { environmentId },
    })
    return response.data.data
  },

  history: async (siteId: string, type: string, key: string) => {
    const response = await axiosInstance.get<{ data: ContentVersionInfo[] }>(API_ENDPOINTS.SITE_CONTENT.VERSIONS(siteId), {
      params: { type, key },
    })
    return response.data.data
  },

  restore: async (siteId: string, item: ContentItem) => {
    const response = await axiosInstance.post<ContentItem>(API_ENDPOINTS.SITE_CONTENT.RESTORE(siteId), item)
    return response.data
  },

  deploy: async (siteId: string, data: ContentDeployRequest) => {
    const response = await axiosInstance.post<{ sent: ContentItem[] }>(API_ENDPOINTS.SITE_CONTENT.DEPLOY(siteId), data)
    return response.data
  },

  remove: async (siteId: string, environmentId: string, items: Array<Pick<ContentItem, 'type' | 'key'>>) => {
    await axiosInstance.post(API_ENDPOINTS.SITE_CONTENT.REMOVE(siteId), { environmentId, items })
  },
}
