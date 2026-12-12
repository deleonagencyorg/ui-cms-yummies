import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SiteDeploymentResponse, SiteEnvironmentResponse } from '@/actions/site-environments'
import { useSiteDeployments } from '@/queries/site-environments'
import { DataTable, NameCell, type Column } from '@/shared/components/organisms/data_table'
import { StateBadge } from './StateBadge'
import { formatDateTime, formatDuration, timeAgo } from './format'

interface DeployHistoryProps {
  siteId: string
  environments: SiteEnvironmentResponse[]
  envId: string
  onEnvChange: (envId: string) => void
}

export function DeployHistory({ siteId, environments, envId, onEnvChange }: DeployHistoryProps) {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading, error, refetch } = useSiteDeployments(siteId, { page, pageSize, environmentId: envId || undefined })

  const columns: Column<SiteDeploymentResponse>[] = [
    {
      key: 'environment',
      header: t('Environment'),
      filter: {
        value: envId,
        options: environments.map((env) => ({ value: env.id, label: env.name })),
        onChange: (value) => {
          setPage(1)
          onEnvChange(value)
        },
      },
      render: (d) => <NameCell title={d.environmentName ?? '—'} detail={d.environmentKind === 'production' ? t('Production') : t('Preview')} />,
    },
    {
      key: 'state',
      header: t('Status'),
      render: (d) => (
        <div className="max-w-sm space-y-1 whitespace-normal">
          <StateBadge state={d.state} />
          {d.errorMessage && (
            <p className={`text-xs ${d.state === 'error' ? 'text-danger' : 'text-muted-foreground'}`}>{d.errorMessage}</p>
          )}
          {d.overridden && (
            <p className="text-xs text-muted-foreground">
              {t('Sent without a review')}
              {d.overrideReason && `: ${d.overrideReason}`}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'started',
      header: t('Started'),
      render: (d) => (
        <span title={formatDateTime(d.createdAt)}>
          <NameCell title={timeAgo(d.createdAt)} detail={d.triggeredByName} />
        </span>
      ),
    },
    { key: 'duration', header: t('Duration'), render: (d) => formatDuration(d.createdAt, d.finishedAt) || '—' },
    {
      key: 'links',
      header: t('Links'),
      align: 'right',
      render: (d) => (
        <span className="inline-flex gap-4">
          {d.vercelUrl && <ExternalLink href={d.vercelUrl}>{t('Open')}</ExternalLink>}
          {d.inspectorUrl && <ExternalLink href={d.inspectorUrl}>{t('Build log')}</ExternalLink>}
        </span>
      ),
    },
  ]

  return (
    <DataTable
      tableId="deployments.history"
      columns={columns}
      data={data?.data ?? []}
      keyExtractor={(d) => d.id}
      loading={isLoading}
      error={!!error}
      onRetry={() => void refetch()}
      emptyMessage={t('No deployments yet.')}
      page={page}
      pageSize={pageSize}
      totalItems={data?.pagination.total ?? 0}
      onPageChange={setPage}
      onPageSizeChange={(size) => {
        setPageSize(size)
        setPage(1)
      }}
      onRefresh={() => void refetch()}
    />
  )
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent-ink hover:underline">
      {children}
    </a>
  )
}
