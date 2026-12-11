import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'
import i18n from '@/i18n'
import { brandingActions } from '@/actions/branding'
import { BRANDING_KEY } from '@/queries/branding'

function errorMessage(error: unknown): string {
  switch (isAxiosError(error) ? error.response?.status : undefined) {
    case 400:
      return i18n.t('The name is too long or the image is not a PNG, JPG or WebP file.')
    case 403:
      return i18n.t('You do not have permission to change the branding.')
    case 413:
      return i18n.t('The image must be at most 2 MB and 4096 x 4096 px.')
    case 503:
      return i18n.t('The server has no file storage configured, so images cannot be uploaded.')
    default:
      return i18n.t('Failed to save the branding')
  }
}

export const useUpdateBranding = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: brandingActions.update,
    onSuccess: (data) => {
      // Updates the sidebar and the tab at once.
      queryClient.setQueryData(BRANDING_KEY, data)
      toast.success(i18n.t('Branding saved'))
    },
    onError: (error) => toast.error(errorMessage(error)),
  })
}
