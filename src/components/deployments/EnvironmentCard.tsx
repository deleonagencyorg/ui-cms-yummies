import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ACTIVE_DEPLOYMENT_STATES, type SiteEnvironmentResponse } from '@/actions/site-environments'
import { deployGateMessage } from '@/constants/deployGate'
import { useDeployCheck } from '@/queries/site-environments'
import { Badge } from '@/shared/components/atoms/badge'
import { Button } from '@/shared/components/atoms/button'
import { ChevronRightIcon, EditIcon, EyeIcon, ListIcon, TrashIcon } from '@/shared/components/atoms/icons'
import { Dropdown, DropdownDivider, DropdownItem } from '@/shared/components/molecules/dropdown'
import { RowMenuIcon } from '@/shared/components/organisms/data_table'
import { StateBadge } from './StateBadge'
import { formatDateTime, formatTime, isPast, timeAgo } from './format'

interface EnvironmentCardProps {
  siteId: string
  environment: SiteEnvironmentResponse
  perEnvironment: boolean
  isRoot: boolean
  /** Saved changes this environment does not show; undefined while unknown. */
  changes?: number
  onShowChanges: () => void
  onShowHistory: () => void
  onDeploy: () => void
  onEdit: () => void
  onDelete: () => void
}

const openTab = (url: string) => window.open(url, '_blank', 'noopener,noreferrer')

export function EnvironmentCard({
  siteId,
  environment: env,
  perEnvironment,
  isRoot,
  changes,
  onShowChanges,
  onShowHistory,
  onDeploy,
  onEdit,
  onDelete,
}: EnvironmentCardProps) {
  const { t } = useTranslation()
  const last = env.lastDeployment
  const building = !!last && ACTIVE_DEPLOYMENT_STATES.includes(last.state)
  const isProduction = env.kind === 'production'
  const waiting = perEnvironment && !!env.pendingSince
  useTick(waiting || building)

  return (
    <article
      aria-label={env.name}
      className="flex min-w-0 flex-col rounded-2xl border border-border bg-card"
    >
      <div className={`flex flex-1 flex-col gap-4 p-5 ${env.isActive ? '' : 'opacity-60'}`}>
        <header className="-mr-2 flex items-start justify-between gap-2 text-card-foreground">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-card-foreground">{env.name}</h2>
              <Badge size="sm" dot={false} variant={isProduction ? 'accent' : 'default'}>
                {isProduction ? t('Production') : t('Preview')}
              </Badge>
              {!env.isActive && <Badge size="sm" dot={false}>{t('Inactive')}</Badge>}
            </div>
            {env.url ? (
              <a
                href={env.url}
                target="_blank"
                rel="noopener noreferrer"
                title={env.url}
                className="mt-1 block truncate text-sm text-accent-ink hover:underline"
              >
                {env.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
              </a>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">{t('No address yet')}</p>
            )}
          </div>
          <Dropdown align="right" trigger={<RowMenuIcon label={t('Options of {{env}}', { env: env.name })} />}>
            {env.url && <DropdownItem icon={<EyeIcon />} onClick={() => openTab(env.url)}>{t('Open the site')}</DropdownItem>}
            {last?.inspectorUrl && (
              <DropdownItem icon={<DocIcon />} onClick={() => openTab(last.inspectorUrl!)}>{t('Last build log')}</DropdownItem>
            )}
            <DropdownItem icon={<ListIcon />} onClick={onShowHistory}>{t('See its builds')}</DropdownItem>
            {isRoot && <DropdownDivider />}
            {isRoot && <DropdownItem icon={<EditIcon />} onClick={onEdit}>{t('Edit')}</DropdownItem>}
            {isRoot && <DropdownItem danger icon={<TrashIcon />} onClick={onDelete}>{t('Delete')}</DropdownItem>}
          </Dropdown>
        </header>

        <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 text-sm">
          <dt className="text-muted-foreground">{t('Last build')}</dt>
          <dd className="text-card-foreground">
            {last ? (
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <StateBadge state={last.state} />
                <span title={`${formatDateTime(last.createdAt)}${last.triggeredByName ? ` · ${last.triggeredByName}` : ''}`}>
                  {timeAgo(last.finishedAt ?? last.createdAt)}
                </span>
              </span>
            ) : (
              t('Never from the CMS')
            )}
          </dd>

          {perEnvironment && (
            <>
              <dt className="text-muted-foreground">{t('Content')}</dt>
              <dd>
                {changes === undefined ? (
                  <span className="text-muted-foreground">…</span>
                ) : changes === 0 ? (
                  <span className="text-card-foreground">{t('Has every saved change')}</span>
                ) : (
                  <button
                    type="button"
                    onClick={onShowChanges}
                    className="inline-flex items-center gap-0.5 rounded-md text-left font-semibold text-accent-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {changes === 1 ? t('1 change not sent') : t('{{n}} changes not sent', { n: changes })}
                    <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
                  </button>
                )}
              </dd>
            </>
          )}
        </dl>

        {last?.state === 'error' && last.errorMessage && (
          <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">{last.errorMessage}</p>
        )}
        {isProduction && env.requiresReview && env.isActive && !perEnvironment && <GateStatus siteId={siteId} envId={env.id} />}
      </div>

      <footer className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border px-5 py-3">
        <p className="min-w-0 flex-1 basis-28 text-xs leading-relaxed text-muted-foreground">
          <NextBuild env={env} building={building} waiting={waiting} perEnvironment={perEnvironment} isRoot={isRoot} />
        </p>
        {!env.deployHookConfigured && isRoot ? (
          <Button size="sm" variant="secondary" onClick={onEdit}>{t('Finish setup')}</Button>
        ) : (
          <Button
            size="sm"
            variant={waiting || !perEnvironment ? 'primary' : 'secondary'}
            onClick={onDeploy}
            loading={building}
            disabled={!env.isActive || !env.deployHookConfigured}
          >
            {building ? t('Building') : perEnvironment ? t('Build now') : t('Deploy now')}
          </Button>
        )}
      </footer>
    </article>
  )
}

/** The one thing to know before pressing the button. */
function NextBuild({ env, building, waiting, perEnvironment, isRoot }: {
  env: SiteEnvironmentResponse
  building: boolean
  waiting: boolean
  perEnvironment: boolean
  isRoot: boolean
}) {
  const { t } = useTranslation()
  if (!env.isActive) return <>{t('Inactive: it does not build.')}</>
  if (!env.deployHookConfigured) {
    return <>{isRoot ? t('Add the Vercel deploy hook to be able to build it.') : t('An administrator still has to connect it to Vercel.')}</>
  }
  if (waiting) {
    if (!env.buildDueAt) return <span className="text-danger">{t('The automatic build failed several times: use Build now.')}</span>
    if (building) return <>{t('New changes will build after this one.')}</>
    if (isPast(env.buildDueAt)) return <>{t('The build starts in a moment.')}</>
    return (
      <span className="text-card-foreground">
        {t('New content builds by itself at {{time}} ({{when}}).', { time: formatTime(env.buildDueAt), when: timeAgo(env.buildDueAt) })}
      </span>
    )
  }
  if (building) return <>{t('It usually takes a few minutes.')}</>
  if (!perEnvironment) return <>{t('A deploy publishes everything that was saved.')}</>
  return <>{env.lastDeployment ? t('Nothing new was sent here since the last build.') : t('Build it once to put its content online.')}</>
}

function GateStatus({ siteId, envId }: { siteId: string; envId: string }) {
  const { t } = useTranslation()
  const { data: check } = useDeployCheck(siteId, envId)
  if (!check || check.reason === 'deploy_hook_not_configured' || check.reason === 'deploy_in_progress') return null

  if (check.allowed) {
    const latest = check.latestPreview
    return (
      <p className="rounded-lg bg-success-soft px-3 py-2 text-xs text-success">
        {t('Ready: {{preview}} was built with the latest content {{when}}.', {
          preview: latest?.environmentName ?? t('A preview'),
          when: timeAgo(latest?.finishedAt ?? latest?.createdAt),
        })}
      </p>
    )
  }
  return (
    <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
      {deployGateMessage(t, check.reason)}
      {check.contentUpdatedAt && (
        <span className="mt-1 block">{t('Last content change: {{when}}', { when: timeAgo(check.contentUpdatedAt) })}</span>
      )}
    </p>
  )
}

/** Repaints while a countdown or a running build is on screen. */
function useTick(active: boolean) {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setTick((n) => n + 1), 15_000)
    return () => window.clearInterval(timer)
  }, [active])
}

function DocIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 9l3 3-3 3M13 15h3M4 5h16v14H4z" />
    </svg>
  )
}
