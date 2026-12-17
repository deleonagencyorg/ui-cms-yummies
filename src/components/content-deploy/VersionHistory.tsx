import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { contentActions, type ContentVersionInfo } from '@/actions/content'
import { formatDateTime } from '@/components/deployments/format'
import { useAuth } from '@/contexts/AuthContext'
import { CONTENT_KEYS, useContentHistory } from '@/queries/content'
import { SITE_ENVIRONMENT_KEYS, useSiteEnvironments } from '@/queries/site-environments'
import { Badge } from '@/shared/components/atoms/badge'
import { Button } from '@/shared/components/atoms/button'
import { Checkbox } from '@/shared/components/atoms/checkbox'
import { ConfirmModal } from '@/shared/components/organisms/confirm_modal'
import { Modal } from '@/shared/components/organisms/modal'
import { useContentDeploy } from './ContentDeployProvider'
import { changeLabel } from './fieldLabels'
import { apiError, reviewReasonLabel } from './labels'
import { VersionChanges } from './VersionChanges'

interface Props {
  siteId: string
  type: string
  itemKey: string
  title?: string
  onClose: () => void
  /** The draft changed: a form that shows the old one must close. */
  onRestored?: () => void
}

type Confirm = { action: 'restore'; version: number } | { action: 'remove'; envId: string; envName: string }

export function VersionHistory({ siteId, type, itemKey, title, onClose, onRestored }: Props) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data: versions, isLoading, error } = useContentHistory(siteId, type, itemKey)
  const { data: environments = [] } = useSiteEnvironments(siteId)
  const [sending, setSending] = useState<number | null>(null)
  const [viewing, setViewing] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const nameOf = (id: string) => environments.find((env) => env.id === id)?.name ?? id

  const change = useMutation({
    mutationFn: async (what: Confirm) => {
      if (what.action === 'restore') await contentActions.restore(siteId, { type, key: itemKey, version: what.version })
      else await contentActions.remove(siteId, what.envId, [{ type, key: itemKey }])
    },
    onSuccess: async (_data, what) => {
      setConfirm(null)
      if (what.action === 'restore') {
        toast.success(t('Version {{n}} is the draft again', { n: what.version }))
        // The draft is shown by every page that has the item.
        await queryClient.invalidateQueries()
        onRestored?.()
        return
      }
      toast.success(t('Removed from {{envs}}', { envs: what.envName }))
      await queryClient.invalidateQueries({ queryKey: CONTENT_KEYS.all })
      await queryClient.invalidateQueries({ queryKey: SITE_ENVIRONMENT_KEYS.all })
    },
    onError: (err) => toast.error(apiError(err)?.error || t('Could not save the changes')),
  })

  return (
    <Modal title={t('History')} description={title} size="lg" onClose={onClose} dismissible>
      {isLoading ? (
        <p className="text-muted-foreground">{t('Loading...')}</p>
      ) : error ? (
        <p className="text-red-500">{t('Could not load the content')}</p>
      ) : !versions?.length ? (
        <p className="text-muted-foreground">{t('There are no versions yet.')}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {versions.map((version, index) => (
            <li key={version.number} className="rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {t('Version {{n}}', { n: version.number })}
                    {index === 0 && <Badge size="sm" dot={false}>{t('Draft')}</Badge>}
                    {version.environments.map((envId) => (
                      <Badge key={envId} size="sm" variant="success">{nameOf(envId)}</Badge>
                    ))}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(version.createdAt)}
                    {version.createdBy && ` · ${version.createdBy}`}
                  </p>
                  {version.changes.length > 0 && (
                    <p className="text-xs text-muted-foreground">{t('Changed')}: {version.changes.map((name) => changeLabel(t, type, name)).join(', ')}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-expanded={viewing === version.number}
                    onClick={() => setViewing(viewing === version.number ? null : version.number)}
                  >
                    {viewing === version.number ? t('Hide changes') : t('View changes')}
                  </Button>
                  {index > 0 && (
                    <Button size="sm" variant="outlined" onClick={() => setConfirm({ action: 'restore', version: version.number })}>
                      {t('Restore as draft')}
                    </Button>
                  )}
                  <Button size="sm" variant="soft" onClick={() => setSending(sending === version.number ? null : version.number)}>
                    {t('Deploy this version')}
                  </Button>
                </div>
              </div>
              {viewing === version.number && (
                <div className="mt-4 border-t border-border pt-4">
                  <VersionChanges siteId={siteId} item={{ type, key: itemKey, version: version.number }} />
                </div>
              )}
              {sending === version.number && (
                <SendVersion
                  siteId={siteId}
                  type={type}
                  itemKey={itemKey}
                  version={version}
                  onDone={() => setSending(null)}
                />
              )}
              {type !== 'site_settings' && version.environments.length > 0 && (
                <p className="mt-3 flex flex-wrap gap-3 text-xs">
                  {version.environments.map((envId) => (
                    <button
                      key={envId}
                      type="button"
                      className="text-red-600 hover:underline"
                      onClick={() => setConfirm({ action: 'remove', envId, envName: nameOf(envId) })}
                    >
                      {t('Remove from {{env}}', { env: nameOf(envId) })}
                    </button>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      <ConfirmModal
        open={!!confirm}
        variant="warning"
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && change.mutate(confirm)}
        loading={change.isPending}
        title={confirm?.action === 'remove' ? t('Remove from {{env}}', { env: confirm.envName }) : t('Restore as draft')}
        description={
          confirm?.action === 'remove'
            ? t('The site stops showing it on {{env}} after the next build. The draft and the other environments keep it.', { env: confirm.envName })
            : t('The current draft is replaced by version {{n}} and saved as a new version. No environment changes.', { n: confirm?.version })
        }
        confirmLabel={confirm?.action === 'remove' ? t('Remove') : t('Restore')}
        cancelLabel={t('Cancel')}
      />
    </Modal>
  )
}

function SendVersion({ siteId, type, itemKey, version, onDone }: {
  siteId: string
  type: string
  itemKey: string
  version: ContentVersionInfo
  onDone: () => void
}) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { data: environments = [] } = useSiteEnvironments(siteId)
  const { deploy, isDeploying } = useContentDeploy()
  const [ticked, setTicked] = useState<string[]>([])
  const targets = environments.filter((env) => env.isActive)

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {targets.map((env) => {
          const blocked = env.kind === 'production' && env.requiresReview && !!version.review
          const here = version.environments.includes(env.id)
          return (
            <Checkbox
              key={env.id}
              label={env.name}
              description={here ? t('Already there') : blocked ? reviewReasonLabel(t, version.review) : undefined}
              disabled={here || (blocked && !user?.isRoot)}
              checked={here || ticked.includes(env.id)}
              onChange={(event) =>
                setTicked((current) => (event.target.checked ? [...current, env.id] : current.filter((id) => id !== env.id)))
              }
            />
          )
        })}
      </div>
      <Button
        size="sm"
        className="self-start"
        disabled={ticked.length === 0}
        loading={isDeploying}
        onClick={() => {
          const chosen = targets.filter((env) => ticked.includes(env.id)).map(({ id, name }) => ({ id, name }))
          void deploy({ siteId, environments: chosen, items: [{ type, key: itemKey, version: version.number }] }).then(onDone)
        }}
      >
        {t('Deploy')}
      </Button>
    </div>
  )
}
