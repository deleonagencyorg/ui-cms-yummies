import i18n from '@/i18n'
import { useMutation, useQueryClient, type UseMutationOptions } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  franchiseActions,
  type FranchiseConfig,
  type CreateFranchiseConfigRequest,
  type UpdateFranchiseConfigRequest,
} from '@/actions/franchises'
import { FRANCHISES_KEYS } from '@/queries/franchises'

function extractError(error: unknown, fallback: string): string {
  return (error as { response?: { data?: { error?: string } } }).response?.data?.error || fallback
}

export const useCreateFranchise = (
  options?: Omit<
    UseMutationOptions<FranchiseConfig, Error, CreateFranchiseConfigRequest>,
    'mutationFn'
  >
) => {
  const queryClient = useQueryClient()

  return useMutation<FranchiseConfig, Error, CreateFranchiseConfigRequest>({
    ...options,
    mutationFn: franchiseActions.create,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: FRANCHISES_KEYS.lists() })
      toast.success(i18n.t('Franchise content created successfully!'))
      options?.onSuccess?.(...args)
    },
    onError: (...args) => {
      toast.error(extractError(args[0], i18n.t('Failed to create franchise content')))
      options?.onError?.(...args)
    },
  })
}

export const useUpdateFranchise = (
  options?: Omit<
    UseMutationOptions<FranchiseConfig, Error, { id: string; data: UpdateFranchiseConfigRequest }>,
    'mutationFn'
  >
) => {
  const queryClient = useQueryClient()

  return useMutation<FranchiseConfig, Error, { id: string; data: UpdateFranchiseConfigRequest }>({
    ...options,
    mutationFn: ({ id, data }) => franchiseActions.update(id, data),
    onSuccess: (...args) => {
      const [, variables] = args
      queryClient.invalidateQueries({ queryKey: FRANCHISES_KEYS.lists() })
      queryClient.invalidateQueries({ queryKey: FRANCHISES_KEYS.detail(variables.id) })
      toast.success(i18n.t('Franchise content updated successfully!'))
      options?.onSuccess?.(...args)
    },
    onError: (...args) => {
      toast.error(extractError(args[0], i18n.t('Failed to update franchise content')))
      options?.onError?.(...args)
    },
  })
}

export const useDeleteFranchise = (
  options?: Omit<UseMutationOptions<void, Error, string>, 'mutationFn'>
) => {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    ...options,
    mutationFn: franchiseActions.delete,
    onSuccess: (...args) => {
      const [, id] = args
      queryClient.invalidateQueries({ queryKey: FRANCHISES_KEYS.lists() })
      queryClient.removeQueries({ queryKey: FRANCHISES_KEYS.detail(id) })
      toast.success(i18n.t('Franchise content deleted successfully!'))
      options?.onSuccess?.(...args)
    },
    onError: (...args) => {
      toast.error(extractError(args[0], i18n.t('Failed to delete franchise content')))
      options?.onError?.(...args)
    },
  })
}
