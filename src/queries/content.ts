import { useQuery } from '@tanstack/react-query'
import { contentActions, type ContentItem, type DiffBase } from '@/actions/content'
import { useSites } from '@/queries/sites'

export const CONTENT_KEYS = {
  all: ['site-content'] as const,
  status: (siteId: string, type?: string, key?: string) => [...CONTENT_KEYS.all, siteId, 'status', type, key] as const,
  changes: (siteId: string, envId: string) => [...CONTENT_KEYS.all, siteId, 'changes', envId] as const,
  history: (siteId: string, type: string, key: string) => [...CONTENT_KEYS.all, siteId, 'history', type, key] as const,
  diff: (siteId: string, item: ContentItem, base: DiffBase) =>
    [...CONTENT_KEYS.all, siteId, 'diff', item.type, item.key, item.version, base.from ?? null, base.environmentId ?? null] as const,
}

/** Whether each environment of the site shows its own versions. */
export function useContentPerEnvironment(siteId: string | null | undefined): boolean {
  const { data } = useSites({ page: 1, pageSize: 100 })
  return !!data?.data.find((site) => site.id === siteId)?.contentPerEnvironment
}

export function useContentStatus(siteId: string, type?: string, key?: string, enabled = true) {
  return useQuery({
    queryKey: CONTENT_KEYS.status(siteId, type, key),
    queryFn: () => contentActions.status(siteId, type, key ? [key] : undefined),
    enabled: enabled && !!siteId,
  })
}

export function useContentChanges(siteId: string, envId: string) {
  return useQuery({
    queryKey: CONTENT_KEYS.changes(siteId, envId),
    queryFn: () => contentActions.changes(siteId, envId),
    enabled: !!siteId && !!envId,
  })
}

export function useContentHistory(siteId: string, type: string, key: string) {
  return useQuery({
    queryKey: CONTENT_KEYS.history(siteId, type, key),
    queryFn: () => contentActions.history(siteId, type, key),
  })
}

export function useContentDiff(siteId: string, item: ContentItem, base: DiffBase = {}) {
  return useQuery({
    queryKey: CONTENT_KEYS.diff(siteId, item, base),
    queryFn: () => contentActions.diff(siteId, item, base),
  })
}
