import { useQuery } from '@tanstack/react-query'
import {
  siteEnvironmentActions,
  ACTIVE_DEPLOYMENT_STATES,
  type SiteDeploymentFilters,
  type SiteDeploymentResponse,
} from '@/actions/site-environments'

const POLL_MS = 10_000

export const SITE_ENVIRONMENT_KEYS = {
  all: ['site-environments'] as const,
  site: (siteId: string) => [...SITE_ENVIRONMENT_KEYS.all, siteId] as const,
  list: (siteId: string) => [...SITE_ENVIRONMENT_KEYS.site(siteId), 'list'] as const,
  checks: (siteId: string) => [...SITE_ENVIRONMENT_KEYS.site(siteId), 'check'] as const,
  check: (siteId: string, envId: string) => [...SITE_ENVIRONMENT_KEYS.checks(siteId), envId] as const,
  deployments: (siteId: string) => [...SITE_ENVIRONMENT_KEYS.site(siteId), 'deployments'] as const,
  deploymentList: (siteId: string, filters?: SiteDeploymentFilters) =>
    [...SITE_ENVIRONMENT_KEYS.deployments(siteId), filters] as const,
}

const isActive = (d?: SiteDeploymentResponse) => !!d && ACTIVE_DEPLOYMENT_STATES.includes(d.state)

export const useSiteEnvironments = (siteId: string | null) => {
  return useQuery({
    queryKey: SITE_ENVIRONMENT_KEYS.list(siteId ?? ''),
    queryFn: () => siteEnvironmentActions.list(siteId!),
    enabled: !!siteId,
    // Keep polling while any environment is building so its status updates.
    refetchInterval: (query) =>
      query.state.data?.some((env) => isActive(env.lastDeployment) || env.buildDueAt) ? POLL_MS : false,
  })
}

export const useDeployCheck = (siteId: string | null, envId: string | null, enabled = true) => {
  return useQuery({
    queryKey: SITE_ENVIRONMENT_KEYS.check(siteId ?? '', envId ?? ''),
    queryFn: () => siteEnvironmentActions.deployCheck(siteId!, envId!),
    enabled: !!siteId && !!envId && enabled,
    refetchInterval: (query) => {
      const reason = query.state.data?.reason
      return reason === 'preview_in_progress' || reason === 'deploy_in_progress' ? POLL_MS : false
    },
  })
}

export const useSiteDeployments = (siteId: string | null, filters?: SiteDeploymentFilters) => {
  return useQuery({
    queryKey: SITE_ENVIRONMENT_KEYS.deploymentList(siteId ?? '', filters),
    queryFn: () => siteEnvironmentActions.listDeployments(siteId!, filters),
    enabled: !!siteId,
    refetchInterval: (query) => (query.state.data?.data.some(isActive) ? POLL_MS : false),
  })
}
