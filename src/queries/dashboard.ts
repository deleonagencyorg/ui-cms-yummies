import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { dashboardActions, type DashboardDays } from '@/actions/dashboard'
import { ACTIVE_DEPLOYMENT_STATES } from '@/actions/site-environments'

export const useDashboard = (days: DashboardDays) =>
  useQuery({
    queryKey: ['dashboard', days],
    queryFn: () => dashboardActions.get(days),
    // The page keeps its last numbers while another range loads.
    placeholderData: keepPreviousData,
    refetchOnMount: 'always',
    refetchInterval: (query) => {
      const building = query.state.data?.sites.some((site) =>
        site.environments.some((env) => env.lastBuildState && ACTIVE_DEPLOYMENT_STATES.includes(env.lastBuildState)))
      return building ? 15_000 : 120_000
    },
  })
