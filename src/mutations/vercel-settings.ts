import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import i18n from '@/i18n'
import { vercelSettingsActions } from '@/actions/vercel-settings'
import { VERCEL_SETTINGS_KEY } from '@/queries/vercel-settings'

function extractError(error: unknown, fallback: string): string {
  const data = (error as { response?: { data?: { error?: string; code?: string } } }).response?.data
  switch (data?.code) {
    case 'vercel_token_rejected':
      return i18n.t('Vercel rejected this token or team ID. Nothing was saved.')
    case 'vercel_token_required':
      return i18n.t('Enter a Vercel token.')
    case 'vercel_unreachable':
      return i18n.t('Vercel could not be reached to check the token. Try again.')
    case 'secrets_not_configured':
      return i18n.t('The server has no SECRETS_ENCRYPTION_KEY, so it cannot store secrets yet.')
    default:
      return data?.error || fallback
  }
}

export const useUpdateVercelSettings = (options?: { onSuccess?: () => void }) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: vercelSettingsActions.update,
    // Don't keep the submitted token in the mutation cache.
    gcTime: 0,
    onSuccess: (data) => {
      queryClient.setQueryData(VERCEL_SETTINGS_KEY, data)
      toast.success(i18n.t('Vercel connected'))
      options?.onSuccess?.()
    },
    onError: (error) => toast.error(extractError(error, i18n.t('Failed to save the Vercel connection'))),
  })
}

export const useDisconnectVercel = (options?: { onSuccess?: () => void }) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: vercelSettingsActions.disconnect,
    onSuccess: (data) => {
      queryClient.setQueryData(VERCEL_SETTINGS_KEY, data)
      toast.success(i18n.t('Saved Vercel token removed'))
      options?.onSuccess?.()
    },
    onError: (error) => toast.error(extractError(error, i18n.t('Failed to remove the Vercel connection'))),
  })
}
