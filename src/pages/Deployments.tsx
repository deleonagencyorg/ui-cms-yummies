import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import type { SiteEnvironmentResponse } from '@/actions/site-environments'
import { AllContent, PendingContent, PerEnvironmentDialog } from '@/components/content-deploy'
import DeployDialog from '@/components/deployments/DeployDialog'
import { DeployHistory } from '@/components/deployments/DeployHistory'
import { EnvironmentCard } from '@/components/deployments/EnvironmentCard'
import EnvironmentFormModal from '@/components/deployments/EnvironmentFormModal'
import VercelSettingsModal from '@/components/deployments/VercelSettingsModal'
import { useAuth } from '@/contexts/AuthContext'
import { useSite } from '@/contexts/SiteContext'
import { useSiteModules } from '@/lib/siteModules'
import { useDeleteSiteEnvironment } from '@/mutations/site-environments'
import { useContentStatus } from '@/queries/content'
import { useSiteEnvironments } from '@/queries/site-environments'
import { useVercelSettings } from '@/queries/vercel-settings'
import { Button } from '@/shared/components/atoms/button'
import { DeployIcon, GridIcon, PlusIcon, SettingsIcon } from '@/shared/components/atoms/icons'
import { Skeleton } from '@/shared/components/atoms/skeleton'
import { Dropdown, DropdownItem } from '@/shared/components/molecules/dropdown'
import { EmptyState } from '@/shared/components/molecules/empty_state'
import { PageHeader } from '@/shared/components/molecules/page_header'
import { Tab, Tabs } from '@/shared/components/molecules/tabs'
import { ConfirmModal } from '@/shared/components/organisms/confirm_modal'

const NO_ENVIRONMENTS: SiteEnvironmentResponse[] = []

export default function Deployments() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isRoot = !!user?.isRoot
  const { selectedSiteId } = useSite()
  const { selectedSite } = useSiteModules()
  const siteId = selectedSiteId!
  const perEnvironment = !!selectedSite?.contentPerEnvironment

  const [params, setParams] = useSearchParams()
  const [deployTarget, setDeployTarget] = useState<SiteEnvironmentResponse | null>(null)
  const [formTarget, setFormTarget] = useState<SiteEnvironmentResponse | 'new' | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SiteEnvironmentResponse | null>(null)
  const [vercelOpen, setVercelOpen] = useState(false)
  const [switchOpen, setSwitchOpen] = useState(false)

  const { data: vercelSettings } = useVercelSettings(isRoot)
  const { data, isLoading, error, refetch } = useSiteEnvironments(siteId)
  const { data: status } = useContentStatus(siteId, undefined, undefined, perEnvironment)
  const deleteMutation = useDeleteSiteEnvironment({ onSuccess: () => setDeleteTarget(null) })

  // Content travels from the previews to production: show them in that order.
  const environments = data
    ? [...data].sort((a, b) => Number(a.kind === 'production') - Number(b.kind === 'production'))
    : NO_ENVIRONMENTS
  const counts: Record<string, number> = {}
  for (const env of status ? environments : []) {
    counts[env.id] = status!.filter((item) => item.environments[env.id] !== item.latest).length
  }

  const envParam = environments.some((env) => env.id === params.get('env')) ? params.get('env')! : ''
  const pendingEnv = envParam || environments.at(-1)?.id || ''
  const views = perEnvironment ? ['changes', 'content', 'history'] : ['history']
  const view = views.includes(params.get('view') ?? '') ? params.get('view')! : views[0]

  const go = (changes: Record<string, string>) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  const showBelow = (changes: Record<string, string>) => {
    go(changes)
    requestAnimationFrame(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      document.getElementById('deployments-detail')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    })
  }

  const history = (
    <DeployHistory
      key={`${siteId}:${envParam}`}
      siteId={siteId}
      environments={environments}
      envId={envParam}
      onEnvChange={(env) => go({ env })}
    />
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Deployments')}
        description={
          perEnvironment
            ? t('Choose what each environment of {{site}} shows, and when it is built.', { site: selectedSite?.name ?? '' })
            : t('Publish the content of {{site}} to its environments.', { site: selectedSite?.name ?? '' })
        }
        actions={
          isRoot && environments.length > 0 ? (
            <>
              <Dropdown
                align="right"
                trigger={
                  <span className="btn btn--secondary btn--md">
                    <SettingsIcon />
                    {t('Settings')}
                  </span>
                }
              >
                <DropdownItem icon={<DeployIcon />} disabled={!vercelSettings} onClick={() => setVercelOpen(true)}>
                  {t('Vercel connection')}
                  <MenuState on={!!vercelSettings?.connected} />
                </DropdownItem>
                <DropdownItem icon={<GridIcon />} disabled={!selectedSite} onClick={() => setSwitchOpen(true)}>
                  {t('Content per environment')}
                  <MenuState on={perEnvironment} />
                </DropdownItem>
              </Dropdown>
              <Button variant="secondary" iconLeft={<PlusIcon />} onClick={() => setFormTarget('new')}>
                {t('Add environment')}
              </Button>
            </>
          ) : undefined
        }
      />

      {environments.length > 0 && vercelSettings && !vercelSettings.connected && (
        <Notice tone="warning" action={t('Connect Vercel')} onAction={() => setVercelOpen(true)}>
          {t('Vercel is not connected, so the CMS cannot tell when a build finishes or if production is ready.')}
        </Notice>
      )}
      {isRoot && environments.length > 0 && selectedSite && !perEnvironment && (
        <Notice action={t('Turn on')} onAction={() => setSwitchOpen(true)}>
          {t('Every environment reads the same content. Turn on content per environment to review changes before production shows them.')}
        </Notice>
      )}

      {isLoading ? (
        <div className={GRID}>
          {[0, 1, 2].map((n) => <Skeleton key={n} variant="rectangular" height={210} />)}
        </div>
      ) : error ? (
        <EmptyState
          title={t('Failed to load environments')}
          action={<Button variant="secondary" onClick={() => void refetch()}>{t('Try again')}</Button>}
        />
      ) : environments.length === 0 ? (
        <EmptyState
          icon={<DeployIcon />}
          title={t('This site has no environments yet.')}
          description={isRoot ? t('Add one per Vercel deployment, e.g. Production and Staging.') : t('Ask an administrator to add them.')}
          action={isRoot && <Button onClick={() => setFormTarget('new')}>{t('Add environment')}</Button>}
        />
      ) : (
        <>
          <div className={GRID}>
            {environments.map((env) => (
              <EnvironmentCard
                key={env.id}
                siteId={siteId}
                environment={env}
                perEnvironment={perEnvironment}
                isRoot={isRoot}
                changes={counts[env.id]}
                onShowChanges={() => showBelow({ view: 'changes', env: env.id })}
                onShowHistory={() => showBelow({ view: 'history', env: env.id })}
                onDeploy={() => setDeployTarget(env)}
                onEdit={() => setFormTarget(env)}
                onDelete={() => setDeleteTarget(env)}
              />
            ))}
          </div>

          <div id="deployments-detail" className="scroll-mt-20">
            {perEnvironment ? (
              <Tabs value={view} onChange={(next) => next !== view && go({ view: next, env: '' })}>
                <Tab value="changes" label={t('Changes to send')}>
                  <PendingContent
                    siteId={siteId}
                    environments={environments}
                    counts={counts}
                    envId={pendingEnv}
                    onEnvChange={(env) => go({ env })}
                  />
                </Tab>
                <Tab value="content" label={t('All content')}>
                  <AllContent siteId={siteId} environments={environments} />
                </Tab>
                <Tab value="history" label={t('Build history')}>{history}</Tab>
              </Tabs>
            ) : (
              <section className="space-y-3">
                <h2 className="text-base font-bold text-card-foreground">{t('Deploy history')}</h2>
                {history}
              </section>
            )}
          </div>
        </>
      )}

      {deployTarget && (
        <DeployDialog siteId={siteId} environment={deployTarget} perEnvironment={perEnvironment} onClose={() => setDeployTarget(null)} />
      )}
      {vercelOpen && vercelSettings && <VercelSettingsModal settings={vercelSettings} onClose={() => setVercelOpen(false)} />}
      {formTarget && (
        <EnvironmentFormModal
          siteId={siteId}
          environment={formTarget === 'new' ? undefined : formTarget}
          copyFrom={perEnvironment ? environments : undefined}
          onClose={() => setFormTarget(null)}
        />
      )}
      <PerEnvironmentDialog siteId={siteId} enabled={perEnvironment} open={switchOpen} onClose={() => setSwitchOpen(false)} />
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate({ siteId, envId: deleteTarget.id })}
        loading={deleteMutation.isPending}
        title={t('Delete environment')}
        description={t('Delete "{{env}}"? Its deploy hook is removed from the CMS; the Vercel project is not touched.', {
          env: deleteTarget?.name ?? '',
        })}
        confirmLabel={t('Delete')}
        cancelLabel={t('Cancel')}
      />
    </div>
  )
}

const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(300px,1fr))]'

function MenuState({ on }: { on: boolean }) {
  const { t } = useTranslation()
  return <span className={`ml-auto pl-4 text-xs font-semibold ${on ? 'text-success' : 'text-muted-foreground'}`}>{on ? t('On') : t('Off')}</span>
}

function Notice({ tone = 'info', action, onAction, children }: {
  tone?: 'info' | 'warning'
  action: string
  onAction: () => void
  children: React.ReactNode
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl px-4 py-2 text-sm ${
        tone === 'warning' ? 'bg-warning-soft text-warning' : 'bg-accent-soft text-accent-ink'
      }`}
    >
      <p className="min-w-0 flex-1 basis-64 py-1">{children}</p>
      <button type="button" onClick={onAction} className="rounded-md py-1 font-bold underline underline-offset-2">{action}</button>
    </div>
  )
}
