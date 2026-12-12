import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import Layout from '@/components/Layout'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import { ContentPanel, PerEnvironmentSwitch } from '@/components/content-deploy'
import DeployDialog from '@/components/deployments/DeployDialog'
import EnvironmentFormModal from '@/components/deployments/EnvironmentFormModal'
import VercelSettingsModal from '@/components/deployments/VercelSettingsModal'
import { formatDateTime, formatDuration, formatTime, isPast, timeAgo } from '@/components/deployments/format'
import { useAuth } from '@/contexts/AuthContext'
import { useSite } from '@/contexts/SiteContext'
import { useSiteModules } from '@/lib/siteModules'
import { useDeployCheck, useSiteDeployments, useSiteEnvironments } from '@/queries/site-environments'
import { useVercelSettings } from '@/queries/vercel-settings'
import { useDeleteSiteEnvironment } from '@/mutations/site-environments'
import { DEPLOYMENT_STATE_STYLES, deployGateMessage, deploymentStateLabel } from '@/constants/deployGate'
import {
  ACTIVE_DEPLOYMENT_STATES,
  type SiteDeploymentResponse,
  type SiteEnvironmentResponse,
} from '@/actions/site-environments'

const columnHelper = createColumnHelper<SiteDeploymentResponse>()

export default function Deployments() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isRoot = !!user?.isRoot
  const { selectedSiteId } = useSite()
  const { selectedSite } = useSiteModules()
  const siteId = selectedSiteId!
  const perEnvironment = !!selectedSite?.contentPerEnvironment

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [envFilter, setEnvFilter] = useState('')
  const [deployTarget, setDeployTarget] = useState<SiteEnvironmentResponse | null>(null)
  const [formTarget, setFormTarget] = useState<SiteEnvironmentResponse | 'new' | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SiteEnvironmentResponse | null>(null)

  const [vercelOpen, setVercelOpen] = useState(false)
  const { data: vercelSettings } = useVercelSettings(isRoot)
  const { data: environments, isLoading: envLoading, error: envError } = useSiteEnvironments(siteId)
  const { data: deployments, isLoading: historyLoading } = useSiteDeployments(siteId, {
    page,
    pageSize,
    environmentId: envFilter || undefined,
  })
  const deleteMutation = useDeleteSiteEnvironment({ onSuccess: () => setDeleteTarget(null) })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<SiteDeploymentResponse, any>[]>(
    () => [
      columnHelper.accessor('environmentName', {
        header: t('Environment'),
        cell: (info) => (
          <span className="text-sm font-medium text-card-foreground">
            {info.getValue() ?? '—'}
            {info.row.original.environmentKind === 'production' && (
              <span className="ml-2 text-xs text-red-600">{t('Production')}</span>
            )}
          </span>
        ),
      }),
      columnHelper.accessor('state', {
        header: t('Status'),
        cell: (info) => <StateBadge deployment={info.row.original} />,
      }),
      columnHelper.accessor('triggeredByName', {
        header: t('Triggered by'),
        cell: (info) => <span className="text-sm text-muted-foreground">{info.getValue() ?? '—'}</span>,
      }),
      columnHelper.accessor('createdAt', {
        header: t('Started'),
        cell: (info) => (
          <span className="text-sm text-muted-foreground" title={formatDateTime(info.getValue())}>
            {timeAgo(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'duration',
        header: t('Duration'),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatDuration(row.original.createdAt, row.original.finishedAt)}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'notes',
        header: t('Notes'),
        cell: ({ row }) => {
          const d = row.original
          return (
            <div className="text-xs space-y-1 whitespace-normal max-w-xs">
              {d.overridden && (
                <span
                  className="inline-block px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-medium"
                  title={d.overrideReason}
                >
                  {t('Review gate overridden')}
                </span>
              )}
              {d.overridden && d.overrideReason && <p className="text-muted-foreground">{d.overrideReason}</p>}
              {d.reviewConfirmed && !d.overridden && (
                <span className="text-muted-foreground">{t('Review confirmed')}</span>
              )}
              {d.errorMessage && (
                <p className={d.state === 'error' ? 'text-red-600' : 'text-muted-foreground'}>{d.errorMessage}</p>
              )}
            </div>
          )
        },
      }),
      columnHelper.display({
        id: 'links',
        header: () => <span className="text-right block">{t('Links')}</span>,
        cell: ({ row }) => (
          <div className="flex gap-3 justify-end text-sm">
            {row.original.vercelUrl && (
              <a href={row.original.vercelUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                {t('Preview')}
              </a>
            )}
            {row.original.inspectorUrl && (
              <a href={row.original.inspectorUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                {t('Build log')}
              </a>
            )}
          </div>
        ),
      }),
    ],
    [t]
  )

  const table = useReactTable({
    data: deployments?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: deployments?.pagination.pageCount ?? 0,
  })

  return (
    <Layout>
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-lg border border-border p-6">
          <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
            <div>
              <h2 className="text-2xl font-bold text-card-foreground">{t('Deployments')}</h2>
              <p className="text-muted-foreground mt-1">
                {perEnvironment
                  ? t('Build the environments of {{site}} and choose the content each one shows.', { site: selectedSite?.name ?? '' })
                  : t('Publish the content of {{site}} to its environments.', { site: selectedSite?.name ?? '' })}
              </p>
            </div>
            {isRoot && (
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setVercelOpen(true)}
                  disabled={!vercelSettings}
                  className="px-4 py-2 border border-border rounded-lg hover:bg-secondary transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {vercelSettings && (
                    <span
                      className={`w-2 h-2 rounded-full ${vercelSettings.connected ? 'bg-green-500' : 'bg-amber-500'}`}
                      aria-hidden="true"
                    />
                  )}
                  {t('Vercel connection')}
                </button>
                <button
                  onClick={() => setFormTarget('new')}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {t('Add environment')}
                </button>
              </div>
            )}
          </div>

          {isRoot && !!environments?.length && selectedSite && (
            <PerEnvironmentSwitch siteId={siteId} enabled={perEnvironment} />
          )}

          {vercelSettings && !vercelSettings.connected && (
            <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-center justify-between gap-3 flex-wrap">
              <span>
                {t('Vercel is not connected. Build status is not followed, so production can only be deployed by overriding the review gate.')}
              </span>
              <button onClick={() => setVercelOpen(true)} className="font-medium underline">
                {t('Connect Vercel')}
              </button>
            </div>
          )}

          {envLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
            </div>
          ) : envError ? (
            <p className="text-center py-12 text-red-500">{t('Failed to load environments')}</p>
          ) : !environments?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>{t('This site has no environments yet.')}</p>
              <p className="mt-1 text-sm">
                {isRoot
                  ? t('Add one per Vercel deployment, e.g. Production and Staging.')
                  : t('Ask an administrator to add them.')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {environments.map((env) => (
                <EnvironmentCard
                  key={env.id}
                  siteId={siteId}
                  environment={env}
                  perEnvironment={perEnvironment}
                  isRoot={isRoot}
                  onDeploy={() => setDeployTarget(env)}
                  onEdit={() => setFormTarget(env)}
                  onDelete={() => setDeleteTarget(env)}
                />
              ))}
            </div>
          )}
        </div>

        {perEnvironment && !!environments?.length && (
          <ContentPanel key={siteId} siteId={siteId} environments={environments} />
        )}

        <div className="bg-card rounded-lg shadow-lg border border-border p-6">
          <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
            <h3 className="text-lg font-semibold text-card-foreground">{t('Deploy history')}</h3>
            <select
              value={envFilter}
              onChange={(e) => {
                setEnvFilter(e.target.value)
                setPage(1)
              }}
              className="px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">{t('All environments')}</option>
              {environments?.map((env) => (
                <option key={env.id} value={env.id}>
                  {env.name}
                </option>
              ))}
            </select>
          </div>

          {historyLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            </div>
          ) : !deployments?.data.length ? (
            <p className="text-center py-8 text-muted-foreground">{t('No deployments yet.')}</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-secondary">
                    {table.getHeaderGroups().map((headerGroup) => (
                      <tr key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <th
                            key={header.id}
                            className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                          >
                            {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody className="divide-y divide-border">
                    {table.getRowModel().rows.map((row) => (
                      <tr key={row.id} className="hover:bg-secondary/50">
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-6 py-4 whitespace-nowrap align-top">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {deployments.pagination.pageCount > 1 && (
                <Pagination
                  currentPage={deployments.pagination.page}
                  pageCount={deployments.pagination.pageCount}
                  pageSize={pageSize}
                  totalItems={deployments.pagination.total}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size)
                    setPage(1)
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>

      {deployTarget && (
        <DeployDialog siteId={siteId} environment={deployTarget} perEnvironment={perEnvironment} onClose={() => setDeployTarget(null)} />
      )}

      {vercelOpen && vercelSettings && (
        <VercelSettingsModal settings={vercelSettings} onClose={() => setVercelOpen(false)} />
      )}

      {formTarget && (
        <EnvironmentFormModal
          siteId={siteId}
          environment={formTarget === 'new' ? undefined : formTarget}
          copyFrom={perEnvironment ? environments : undefined}
          onClose={() => setFormTarget(null)}
        />
      )}

      {deleteTarget && (
        <Modal title={t('Delete environment')} onClose={() => setDeleteTarget(null)}>
          <div className="p-6 space-y-4">
            <p className="text-card-foreground">
              {t('Delete "{{env}}"? Its deploy hook is removed from the CMS; the Vercel project is not touched.', {
                env: deleteTarget.name,
              })}
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 border border-border rounded-lg hover:bg-secondary">
                {t('Cancel')}
              </button>
              <button
                onClick={() => deleteMutation.mutate({ siteId, envId: deleteTarget.id })}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? t('Deleting...') : t('Delete')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  )
}

interface EnvironmentCardProps {
  siteId: string
  environment: SiteEnvironmentResponse
  perEnvironment: boolean
  isRoot: boolean
  onDeploy: () => void
  onEdit: () => void
  onDelete: () => void
}

function EnvironmentCard({ siteId, environment: env, perEnvironment, isRoot, onDeploy, onEdit, onDelete }: EnvironmentCardProps) {
  const { t } = useTranslation()
  const last = env.lastDeployment
  const building = !!last && ACTIVE_DEPLOYMENT_STATES.includes(last.state)
  const isProduction = env.kind === 'production'

  return (
    <div
      className={`rounded-lg border p-5 space-y-4 ${
        isProduction ? 'border-red-200 dark:border-red-900' : 'border-border'
      } ${env.isActive ? '' : 'opacity-60'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-base font-semibold text-card-foreground">{env.name}</h4>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                isProduction ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
              }`}
            >
              {isProduction ? t('Production') : t('Preview')}
            </span>
            {!env.isActive && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">{t('Inactive')}</span>
            )}
          </div>
          {env.url && (
            <a
              href={env.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary hover:underline break-all"
            >
              {env.url}
            </a>
          )}
          {env.gitBranch && (
            <p className="text-xs text-muted-foreground mt-1">
              {t('Branch')}: <code>{env.gitBranch}</code>
            </p>
          )}
        </div>
        {isRoot && (
          <div className="flex gap-2 shrink-0">
            <button onClick={onEdit} className="text-sm text-primary hover:underline">
              {t('Edit')}
            </button>
            <button onClick={onDelete} className="text-sm text-red-600 hover:underline">
              {t('Delete')}
            </button>
          </div>
        )}
      </div>

      <div className="text-sm text-muted-foreground">
        {last ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span>{t('Last deploy')}:</span>
            <StateBadge deployment={last} />
            <span title={formatDateTime(last.createdAt)}>{timeAgo(last.createdAt)}</span>
            {last.triggeredByName && <span>· {last.triggeredByName}</span>}
          </div>
        ) : (
          <span>{t('Never deployed from the CMS')}</span>
        )}
      </div>

      {perEnvironment && env.pendingSince && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
          {t('Content changes waiting since {{when}}.', { when: timeAgo(env.pendingSince) })}{' '}
          {!env.buildDueAt
            ? t('The automatic build failed several times: use Build now.')
            : !env.deployHookConfigured
              ? null
              : isPast(env.buildDueAt)
                ? t('The build starts in a moment.')
                : t('Next build at {{time}} ({{when}}).', { time: formatTime(env.buildDueAt), when: timeAgo(env.buildDueAt) })}
        </div>
      )}

      {isProduction && env.requiresReview && env.isActive && !perEnvironment && <GateStatus siteId={siteId} envId={env.id} />}

      {!env.deployHookConfigured && (
        <p className="text-xs text-amber-700">
          {isRoot
            ? t('No deploy hook yet. Edit the environment to add one.')
            : t('This environment has no deploy hook configured.')}
        </p>
      )}

      <button
        onClick={onDeploy}
        disabled={!env.isActive || !env.deployHookConfigured || building}
        className={`w-full px-4 py-2 rounded-lg text-white font-medium disabled:opacity-50 transition-colors ${
          isProduction ? 'bg-red-600 hover:bg-red-700' : 'bg-primary hover:bg-primary/90'
        }`}
      >
        {building ? t('Deploying...') : perEnvironment ? t('Build now') : t('Deploy {{env}}', { env: env.name })}
      </button>
    </div>
  )
}

function GateStatus({ siteId, envId }: { siteId: string; envId: string }) {
  const { t } = useTranslation()
  const { data: check } = useDeployCheck(siteId, envId)
  if (!check || check.reason === 'deploy_hook_not_configured' || check.reason === 'deploy_in_progress') return null

  if (check.allowed) {
    const latest = check.latestPreview
    return (
      <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-xs text-green-800">
        {t('Ready: {{preview}} was built with the latest content {{when}}.', {
          preview: latest?.environmentName ?? t('A preview'),
          when: timeAgo(latest?.finishedAt ?? latest?.createdAt),
        })}
      </div>
    )
  }
  return (
    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
      {deployGateMessage(t, check.reason)}
      {check.contentUpdatedAt && (
        <span className="block mt-1 opacity-80">
          {t('Last content change: {{when}}', { when: timeAgo(check.contentUpdatedAt) })}
        </span>
      )}
    </div>
  )
}

function StateBadge({ deployment }: { deployment: SiteDeploymentResponse }) {
  const { t } = useTranslation()
  const active = ACTIVE_DEPLOYMENT_STATES.includes(deployment.state)
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${DEPLOYMENT_STATE_STYLES[deployment.state]}`}
    >
      {active && <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />}
      {deploymentStateLabel(t, deployment.state)}
    </span>
  )
}
