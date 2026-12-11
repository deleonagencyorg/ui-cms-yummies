import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import i18n from '@/i18n'
import { permissionsActions } from '@/actions/permissions'
import { USER_PERMISSIONS_KEY } from '@/queries/permissions'

export const useManageUserPermissions = (options?: { onSuccess?: () => void }) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: permissionsActions.manage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USER_PERMISSIONS_KEY })
      toast.success(i18n.t('Permissions saved'))
      options?.onSuccess?.()
    },
    onError: () => toast.error(i18n.t('Failed to save the permissions')),
  })
}
