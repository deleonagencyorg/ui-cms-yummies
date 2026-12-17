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

export interface FieldChange {
  field: string
  before: unknown
  after: unknown
}

/** A row that only one of the two versions has. */
export interface DiffRow {
  position: number
  label: string
  values: Record<string, unknown>
}

export interface DiffRowChange {
  position: number
  label: string
  fields: FieldChange[]
}

export interface TableDiff {
  table: string
  added: DiffRow[]
  removed: DiffRow[]
  changed: DiffRowChange[]
  reordered: boolean
}

export interface DiffMedia {
  fileName: string
  fileType: string
  url: string
  thumbnailUrl: string
}

export interface ContentDiff {
  type: string
  key: string
  /** 0 when there is nothing older to compare with: everything is new. */
  from: number
  to: number
  fields: FieldChange[]
  tables: TableDiff[]
  /** Files and items named by the IDs in the values. */
  media: Record<string, DiffMedia>
  refs: Record<string, string>
}

/** What to compare a version with: the one before it, another one, or what an environment shows. */
export interface DiffBase {
  from?: number
  environmentId?: string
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

  diff: async (siteId: string, item: ContentItem, base: DiffBase = {}) => {
    const response = await axiosInstance.get<ContentDiff>(API_ENDPOINTS.SITE_CONTENT.DIFF(siteId), {
      params: { type: item.type, key: item.key, to: item.version, ...base },
    })
    return response.data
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
