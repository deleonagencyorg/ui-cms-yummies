import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { contentActions } from '@/actions/content'
import { Button } from '@/shared/components/atoms/button'
import { ConfirmModal } from '@/shared/components/organisms/confirm_modal'
import { apiError } from './labels'

/** Root only: turns content per environment on or off for a site. */
export function PerEnvironmentSwitch({ siteId, enabled }: { siteId: string; enabled: boolean }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const change = useMutation({
    mutationFn: () => contentActions.setPerEnvironment(siteId, !enabled),
    onSuccess: async () => {
      setOpen(false)
      await queryClient.invalidateQueries()
      toast.success(enabled ? t('All environments share the same content again') : t('Each environment has its own content now'))
    },
    onError: (error) => toast.error(apiError(error)?.error || t('Could not save the changes')),
  })

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3 text-sm">
        <div>
          <p className="font-semibold text-card-foreground">
            {t('Content per environment')}: {enabled ? t('On') : t('Off')}
          </p>
          <p className="text-muted-foreground">
            {enabled
              ? t('Saving creates a draft. Each environment only shows the versions sent to it.')
              : t('Every environment reads the same content: a build publishes everything that was saved.')}
          </p>
        </div>
        <Button variant="outlined" size="sm" onClick={() => setOpen(true)}>{enabled ? t('Turn off') : t('Turn on')}</Button>
      </div>
      <ConfirmModal
        open={open}
        variant={enabled ? 'danger' : 'warning'}
        onClose={() => setOpen(false)}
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
    </>
  )
}
