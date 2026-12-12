import { useEffect, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/contexts/AuthContext'
import { useSite } from '@/contexts/SiteContext'
import { removeDeployForm, subscribeDeployForms, tickedEnvironments, updateDeployForm } from '@/lib/savedVersions'
import { useContentPerEnvironment, useContentStatus } from '@/queries/content'
import { useSiteEnvironments } from '@/queries/site-environments'
import { Button } from '@/shared/components/atoms/button'
import { Checkbox } from '@/shared/components/atoms/checkbox'
import { VersionBadges } from './VersionBadges'
import { VersionHistory } from './VersionHistory'

interface DeployTargetsProps {
  /** Content type of the API, e.g. "product". */
  type: string
  /** The item being edited; leave it out when creating, or when a form saves many. */
  itemKey?: string
  /** Tells apart forms of the same type that share a page. Same value in SaveLabel. */
  formKey?: string
  /** Defaults to the selected site. */
  siteId?: string
  /** For forms that share a page with others: whether this one is saving. */
  saving?: boolean
  onRestored?: () => void
}

// Their own "published" switch can hide them from an environment that has them.
const WITH_STATUS = new Set(['page', 'news', 'promotion'])

/**
 * Where a save goes. Nothing ticked = only a draft. It shows nothing for sites
 * whose environments share the same live content.
 */
export function DeployTargets(props: DeployTargetsProps) {
  const { selectedSiteId } = useSite()
  const siteId = props.siteId || selectedSiteId
  const enabled = useContentPerEnvironment(siteId)
  return siteId && enabled ? <Targets key={siteId} {...props} siteId={siteId} /> : null
}

function Targets({ type, itemKey, formKey, siteId, saving, onRestored }: DeployTargetsProps & { siteId: string }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { data: environments = [] } = useSiteEnvironments(siteId)
  const { data: status } = useContentStatus(siteId, type, itemKey, !!itemKey)
  const [ticked, setTicked] = useState<string[]>([])
  const [historyOpen, setHistoryOpen] = useState(false)
  const [formId] = useState(() => Symbol('deploy-form'))

  const active = environments.filter((env) => env.isActive)
  const chosen = active.filter((env) => ticked.includes(env.id))
  const chosenKey = chosen.map((env) => `${env.id}=${env.name}`).join('|')

  useEffect(() => {
    updateDeployForm(formId, {
      types: [type],
      itemKey,
      formKey,
      siteId,
      saving,
      environments: chosenKey
        ? chosenKey.split('|').map((pair) => {
            const [id, ...name] = pair.split('=')
            return { id, name: name.join('=') }
          })
        : [],
    })
  }, [formId, type, itemKey, formKey, siteId, saving, chosenKey])
  useEffect(() => () => removeDeployForm(formId), [formId])

  const current = status?.[0]

  return (
    <fieldset className="min-w-0 rounded-lg border border-border bg-secondary/40 p-4">
      <legend className="sr-only">{t('Deploy this version to')}</legend>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-card-foreground">{t('Deploy this version to')}</p>
        {current && itemKey && (
          <div className="flex flex-wrap items-center gap-2">
            <VersionBadges status={current} environments={environments} />
            <Button size="sm" variant="ghost" onClick={() => setHistoryOpen(true)}>{t('History')}</Button>
          </div>
        )}
      </div>

      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('This site has no environments yet.')}</p>
      ) : (
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {active.map((env) => {
            const review = env.kind === 'production' && env.requiresReview
            return (
              <Checkbox
                key={env.id}
                label={env.name}
                description={
                  review ? (user?.isRoot ? t('Skips the review: asks for a reason') : t('Send it to a preview first')) : undefined
                }
                disabled={review && !user?.isRoot}
                checked={ticked.includes(env.id)}
                onChange={(event) =>
                  setTicked((list) => (event.target.checked ? [...list, env.id] : list.filter((id) => id !== env.id)))
                }
              />
            )
          })}
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        {chosen.length === 0
          ? t('Nothing selected: it is saved as a draft and no site changes.')
          : t('The environments you leave unticked keep the version they have.')}
        {WITH_STATUS.has(type) && ` ${t('If its own status is not Published, the site does not show it.')}`}
        {type === 'brand' && ` ${t('Brands are shared: other sites get this change from their own Deployments page.')}`}
      </p>

      {historyOpen && itemKey && (
        <VersionHistory
          siteId={siteId}
          type={type}
          itemKey={itemKey}
          title={current?.title}
          onClose={() => setHistoryOpen(false)}
          onRestored={() => {
            setHistoryOpen(false)
            onRestored?.()
          }}
        />
      )}
    </fieldset>
  )
}

/** Text of the submit button: says what the ticked environments will do. */
export function SaveLabel({ type, itemKey, formKey, fallback }: {
  type: string
  itemKey?: string
  formKey?: string
  fallback: string
}) {
  const { t } = useTranslation()
  const names = useSyncExternalStore(subscribeDeployForms, () => tickedEnvironments(type, itemKey, formKey))
  if (names === null) return <>{fallback}</>
  return <>{names ? t('Save and deploy to {{envs}}', { envs: names }) : t('Save as draft')}</>
}
