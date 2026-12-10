import i18n from '@/i18n'
import { useMutation, useQueryClient, type UseMutationOptions } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  promotionActions,
  type PromotionPageConfig,
  type UpsertPromotionPageConfigRequest,
  type PromotionResponse,
  type CreatePromotionRequest,
  type UpdatePromotionRequest,
} from '@/actions/promotions'
import { PROMOTIONS_KEYS } from '@/queries/promotions'

function extractError(error: unknown, fallback: string): string {
  return (error as { response?: { data?: { error?: string } } }).response?.data?.error || fallback
}

export const useUpsertPromotionPage = (
  options?: Omit<
    UseMutationOptions<PromotionPageConfig, Error, UpsertPromotionPageConfigRequest>,
    'mutationFn'
  >
) => {
  const queryClient = useQueryClient()
  return useMutation<PromotionPageConfig, Error, UpsertPromotionPageConfigRequest>({
    ...options,
    mutationFn: promotionActions.upsertPage,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: PROMOTIONS_KEYS.all })
      toast.success(i18n.t('Promotion page saved successfully!'))
      options?.onSuccess?.(...args)
    },
    onError: (...args) => {
      toast.error(extractError(args[0], i18n.t('Failed to save promotion page')))
      options?.onError?.(...args)
    },
  })
}

export const useCreatePromotion = (
  options?: Omit<
    UseMutationOptions<PromotionResponse, Error, CreatePromotionRequest>,
    'mutationFn'
  >
) => {
  const queryClient = useQueryClient()
  return useMutation<PromotionResponse, Error, CreatePromotionRequest>({
    ...options,
    mutationFn: promotionActions.create,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: PROMOTIONS_KEYS.lists() })
      toast.success(i18n.t('Promotion created successfully!'))
      options?.onSuccess?.(...args)
    },
    onError: (...args) => {
      toast.error(extractError(args[0], i18n.t('Failed to create promotion')))
      options?.onError?.(...args)
    },
  })
}

export const useUpdatePromotion = (
  options?: Omit<
    UseMutationOptions<PromotionResponse, Error, { id: string; data: UpdatePromotionRequest }>,
    'mutationFn'
  >
) => {
  const queryClient = useQueryClient()
  return useMutation<PromotionResponse, Error, { id: string; data: UpdatePromotionRequest }>({
    ...options,
    mutationFn: ({ id, data }) => promotionActions.update(id, data),
    onSuccess: (...args) => {
      const [, variables] = args
      queryClient.invalidateQueries({ queryKey: PROMOTIONS_KEYS.lists() })
      queryClient.invalidateQueries({ queryKey: PROMOTIONS_KEYS.detail(variables.id) })
      toast.success(i18n.t('Promotion updated successfully!'))
      options?.onSuccess?.(...args)
    },
    onError: (...args) => {
      toast.error(extractError(args[0], i18n.t('Failed to update promotion')))
      options?.onError?.(...args)
    },
  })
}

export const useDeletePromotion = (
  options?: Omit<UseMutationOptions<void, Error, string>, 'mutationFn'>
) => {
  const queryClient = useQueryClient()
  return useMutation<void, Error, string>({
    ...options,
    mutationFn: promotionActions.delete,
    onSuccess: (...args) => {
      const [, id] = args
      queryClient.invalidateQueries({ queryKey: PROMOTIONS_KEYS.lists() })
      queryClient.removeQueries({ queryKey: PROMOTIONS_KEYS.detail(id) })
      toast.success(i18n.t('Promotion deleted successfully!'))
      options?.onSuccess?.(...args)
    },
    onError: (...args) => {
      toast.error(extractError(args[0], i18n.t('Failed to delete promotion')))
      options?.onError?.(...args)
    },
  })
}
