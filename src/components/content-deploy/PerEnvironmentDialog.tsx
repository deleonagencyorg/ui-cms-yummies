import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { contentActions } from '@/actions/content'
import { ConfirmModal } from '@/shared/components/organisms/confirm_modal'
import { apiError } from './labels'

/** Root only: confirms turning content per environment on or off for a site. */
export function PerEnvironmentDialog({ siteId, enabled, open, onClose }: {
  siteId: string
  enabled: boolean
  open: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const change = useMutation({
    mutationFn: () => contentActions.setPerEnvironment(siteId, !enabled),
    onSuccess: async () => {
      onClose()
      await queryClient.invalidateQueries()
      toast.success(enabled ? t('All environments share the same content again') : t('Each environment has its own content now'))
    },
    onError: (error) => toast.error(apiError(error)?.error || t('Could not save the changes')),
  })

  return (
    <ConfirmModal
      open={open}
      variant={enabled ? 'danger' : 'warning'}
      onClose={onClose}
      onConfirm={() => change.mutate()}
      loading={change.isPending}
      title={enabled ? t('Turn off content per environment') : t('Turn on content per environment')}
      description={
        enabled
          ? t('Drafts that were never sent will show on every environment, production included, with its next build. The list of what each environment shows is lost.')
          : t('Every environment starts with the content the site has now, so nothing changes yet. From then on, saved changes only reach the environments you choose.')
      }
      confirmLabel={enabled ? t('Turn off') : t('Turn on')}
      cancelLabel={t('Cancel')}
    />
  )
}
