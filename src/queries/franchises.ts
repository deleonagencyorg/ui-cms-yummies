import { useQuery, type UseQueryOptions } from '@tanstack/react-query'
import {
  franchiseActions,
  type FranchiseConfig,
  type FranchiseListResponse,
  type FranchiseFiltersRequest,
} from '@/actions/franchises'

export const FRANCHISES_KEYS = {
  all: ['franchises'] as const,
  lists: () => [...FRANCHISES_KEYS.all, 'list'] as const,
  list: (filters?: FranchiseFiltersRequest) => [...FRANCHISES_KEYS.lists(), filters] as const,
  details: () => [...FRANCHISES_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...FRANCHISES_KEYS.details(), id] as const,
}

export const useFranchisesList = (
  filters?: FranchiseFiltersRequest,
  options?: Omit<UseQueryOptions<FranchiseListResponse, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<FranchiseListResponse, Error>({
    queryKey: FRANCHISES_KEYS.list(filters),
    queryFn: () => franchiseActions.getAll(filters),
    ...options,
    enabled: (options?.enabled ?? true) && !!filters?.siteId,
  })
}

export const useFranchise = (
  id: string,
  options?: Omit<UseQueryOptions<FranchiseConfig, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<FranchiseConfig, Error>({
    queryKey: FRANCHISES_KEYS.detail(id),
    queryFn: () => franchiseActions.getById(id),
    enabled: !!id,
    ...options,
  })
}
