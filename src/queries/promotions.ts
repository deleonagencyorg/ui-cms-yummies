import { useQuery, type UseQueryOptions } from '@tanstack/react-query'
import {
  promotionActions,
  type PromotionPageConfig,
  type PromotionPageFiltersRequest,
  type PromotionListResponse,
  type PromotionResponse,
  type PromotionFiltersRequest,
} from '@/actions/promotions'

export const PROMOTIONS_KEYS = {
  all: ['promotions'] as const,
  page: (filters: PromotionPageFiltersRequest) =>
    [...PROMOTIONS_KEYS.all, 'page', filters] as const,
  lists: () => [...PROMOTIONS_KEYS.all, 'list'] as const,
  list: (filters?: PromotionFiltersRequest) =>
    [...PROMOTIONS_KEYS.lists(), filters] as const,
  details: () => [...PROMOTIONS_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...PROMOTIONS_KEYS.details(), id] as const,
}

export const usePromotionPage = (
  filters: PromotionPageFiltersRequest | null,
  options?: Omit<UseQueryOptions<PromotionPageConfig | null, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<PromotionPageConfig | null, Error>({
    queryKey: PROMOTIONS_KEYS.page(filters ?? { siteId: '', languageCode: '' }),
    queryFn: () => promotionActions.getPage(filters!),
    ...options,
    enabled: (options?.enabled ?? true) && !!filters?.siteId && !!filters?.languageCode,
  })
}

export const usePromotionsList = (
  filters?: PromotionFiltersRequest,
  options?: Omit<UseQueryOptions<PromotionListResponse, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<PromotionListResponse, Error>({
    queryKey: PROMOTIONS_KEYS.list(filters),
    queryFn: () => promotionActions.getAll(filters),
    ...options,
    enabled: (options?.enabled ?? true) && !!filters?.siteId,
  })
}

export const usePromotion = (
  id: string,
  options?: Omit<UseQueryOptions<PromotionResponse, Error>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<PromotionResponse, Error>({
    queryKey: PROMOTIONS_KEYS.detail(id),
    queryFn: () => promotionActions.getById(id),
    enabled: !!id,
    ...options,
  })
}
