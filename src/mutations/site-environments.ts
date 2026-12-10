import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import i18n from '@/i18n'
import {
  siteEnvironmentActions,
  type CreateSiteEnvironmentRequest,
  type DeployRequest,
  type UpdateSiteEnvironmentRequest,
} from '@/actions/site-environments'
import { SITE_ENVIRONMENT_KEYS } from '@/queries/site-environments'
import { deployGateMessage } from '@/constants/deployGate'

type ApiError = { response?: { data?: { error?: string; code?: string } } }

function extractError(error: unknown, fallback: string): string {
  const data = (error as ApiError).response?.data
  if (data?.code) {
    const known = deployGateMessage(i18n.t, data.code)
    if (known && known !== data.code) return known
  }
  return data?.error || fallback
}

export function deployErrorCode(error: unknown): string | undefined {
  return (error as ApiError).response?.data?.code
}

const useInvalidateSite = () => {
  const queryClient = useQueryClient()
  return (siteId: string) => queryClient.invalidateQueries({ queryKey: SITE_ENVIRONMENT_KEYS.site(siteId) })
}

export const useCreateSiteEnvironment = (options?: { onSuccess?: () => void }) => {
  const invalidate = useInvalidateSite()
  return useMutation({
    mutationFn: ({ siteId, data }: { siteId: string; data: CreateSiteEnvironmentRequest }) =>
      siteEnvironmentActions.create(siteId, data),
    onSuccess: async (_data, { siteId }) => {
      await invalidate(siteId)
      toast.success(i18n.t('Environment created'))
      options?.onSuccess?.()
    },
    onError: (error) => toast.error(extractError(error, i18n.t('Failed to create environment'))),
  })
}

export const useUpdateSiteEnvironment = (options?: { onSuccess?: () => void }) => {
  const invalidate = useInvalidateSite()
  return useMutation({
    mutationFn: ({ siteId, envId, data }: { siteId: string; envId: string; data: UpdateSiteEnvironmentRequest }) =>
      siteEnvironmentActions.update(siteId, envId, data),
    onSuccess: async (_data, { siteId }) => {
      await invalidate(siteId)
      toast.success(i18n.t('Environment updated'))
      options?.onSuccess?.()
    },
    onError: (error) => toast.error(extractError(error, i18n.t('Failed to update environment'))),
  })
}

export const useDeleteSiteEnvironment = (options?: { onSuccess?: () => void }) => {
  const invalidate = useInvalidateSite()
  return useMutation({
    mutationFn: ({ siteId, envId }: { siteId: string; envId: string }) =>
      siteEnvironmentActions.delete(siteId, envId),
    onSuccess: async (_data, { siteId }) => {
      await invalidate(siteId)
      toast.success(i18n.t('Environment deleted'))
      options?.onSuccess?.()
    },
    onError: (error) => toast.error(extractError(error, i18n.t('Failed to delete environment'))),
  })
}

export const useDeploy = (options?: { onSuccess?: () => void }) => {
  const invalidate = useInvalidateSite()
  return useMutation({
    mutationFn: ({ siteId, envId, data }: { siteId: string; envId: string; data: DeployRequest }) =>
      siteEnvironmentActions.deploy(siteId, envId, data),
    onSuccess: async (deployment, { siteId }) => {
      await invalidate(siteId)
      toast.success(i18n.t('Deploy of {{env}} started', { env: deployment.environmentName ?? '' }))
      options?.onSuccess?.()
    },
    onError: async (error, { siteId }) => {
      // A failed hook is still recorded in the history; refresh it.
      await invalidate(siteId)
      toast.error(extractError(error, i18n.t('Failed to start deploy')))
    },
  })
}
