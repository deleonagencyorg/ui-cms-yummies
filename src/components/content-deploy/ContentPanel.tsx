import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ContentChange, ContentItem, ContentStatus } from '@/actions/content'
import type { SiteEnvironmentResponse } from '@/actions/site-environments'
import { formatDateTime, timeAgo } from '@/components/deployments/format'
import { useContentChanges, useContentStatus } from '@/queries/content'
import { Badge } from '@/shared/components/atoms/badge'
import { Button } from '@/shared/components/atoms/button'
import { Checkbox } from '@/shared/components/atoms/checkbox'
import { CheckIcon } from '@/shared/components/atoms/icons'
import { Skeleton } from '@/shared/components/atoms/skeleton'
import { Modal } from '@/shared/components/organisms/modal'
import { EmptyState } from '@/shared/components/molecules/empty_state'
import { SearchInput } from '@/shared/components/molecules/search_input'
import { Segmented } from '@/shared/components/molecules/segmented'
import { ClientDataTable, NameCell, type ClientDataTableColumn } from '@/shared/components/organisms/data_table'
import { useContentDeploy } from './ContentDeployProvider'
import { contentTypeLabel, reviewReasonLabel } from './labels'
import { VersionChanges } from './VersionChanges'
import { VersionHistory } from './VersionHistory'

const PAGE = 50
const idOf = (item: Pick<ContentStatus, 'type' | 'key'>) => `${item.type}:${item.key}`

interface PendingContentProps {
  siteId: string
  environments: SiteEnvironmentResponse[]
  /** Saved changes each environment does not show, by environment ID. */
  counts: Record<string, number>
  envId: string
  onEnvChange: (envId: string) => void
}

/** Saved changes that an environment does not show yet, ready to be sent. */
export function PendingContent({ siteId, environments, counts, envId, onEnvChange }: PendingContentProps) {
  const { t } = useTranslation()
  const env = environments.find((item) => item.id === envId)
  if (!env) return null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-sm text-muted-foreground">{t('Not sent yet to')}</span>
        <Segmented
          label={t('Not sent yet to')}
          value={env.id}
          onChange={onEnvChange}
          options={environments.map((item) => ({
            value: item.id,
            label: (
              <>
                {item.name}
                {!!counts[item.id] && <small className="ml-1.5 text-xs font-medium opacity-75">{counts[item.id]}</small>}
              </>
            ),
          }))}
        />
      </div>
      <PendingList key={env.id} siteId={siteId} env={env} />
    </div>
  )
}

function PendingList({ siteId, env }: { siteId: string; env: SiteEnvironmentResponse }) {
  const { t } = useTranslation()
  const { data, isLoading, error } = useContentChanges(siteId, env.id)
  const { deploy, isDeploying } = useContentDeploy()
  const [selected, setSelected] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [history, setHistory] = useState<ContentStatus | null>(null)
  const [comparing, setComparing] = useState<ContentChange | null>(null)

  const found = useMemo(() => {
    const text = search.trim().toLowerCase()
    return (data ?? [])
      .filter((item) => !text || `${item.title} ${contentTypeLabel(t, item.type)}`.toLowerCase().includes(text))
      .sort((a, b) => Number(b.ready > 0) - Number(a.ready > 0) || b.updatedAt.localeCompare(a.updatedAt))
  }, [data, search, t])

  if (isLoading) return <Skeleton variant="rectangular" height={180} />
  if (error) return <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t('Could not load the content')}</p>
  if (!data?.length) {
    return (
      <EmptyState
        icon={<CheckIcon />}
        title={t('{{env}} is up to date', { env: env.name })}
        description={t('It shows the latest version of everything that was saved.')}
      />
    )
  }

  // Only what is on screen can be selected, so nothing hidden by a search is sent.
  const ready = found.filter((item) => item.ready > 0)
  const chosen = ready.filter((item) => selected.includes(idOf(item)))

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        {ready.length === 0 && !search ? (
          <p className="min-w-0 flex-1 basis-64 text-sm text-card-foreground">
            {t('Nothing is ready for {{env}} yet: each change must first finish a build on a preview.', { env: env.name })}
          </p>
        ) : (
          <Checkbox
            label={chosen.length > 0 ? t('{{n}} selected', { n: chosen.length }) : t('Select all that are ready ({{n}})', { n: ready.length })}
            checked={ready.length > 0 && chosen.length === ready.length}
            indeterminate={chosen.length > 0 && chosen.length < ready.length}
            disabled={ready.length === 0}
            onChange={() => setSelected(chosen.length === ready.length ? [] : ready.map(idOf))}
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          {data.length > 10 && (
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value)
                setLimit(PAGE)
              }}
              placeholder={t('Search content...')}
            />
          )}
          {ready.length > 0 && (
            <Button
              disabled={chosen.length === 0 || !env.isActive}
              loading={isDeploying}
              onClick={() =>
                void deploy({
                  siteId,
                  environments: [{ id: env.id, name: env.name }],
                  items: chosen.map((item) => ({ type: item.type, key: item.key, version: item.ready })),
                })
              }
            >
              {t('Send to {{env}}', { env: env.name })}
            </Button>
          )}
        </div>
      </div>

      <ul className="divide-y divide-border">
        {found.slice(0, limit).map((item) => (
          <PendingRow
            key={idOf(item)}
            item={item}
            selected={chosen.includes(item)}
            onSelect={(checked) =>
              setSelected((list) => (checked ? [...list, idOf(item)] : list.filter((id) => id !== idOf(item))))
            }
            onHistory={() => setHistory(item)}
            onCompare={() => setComparing(item)}
          />
        ))}
      </ul>
      {found.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t('Nothing matches your search.')}</p>}
      {found.length > limit && (
        <div className="border-t border-border px-5 py-2">
          <Button variant="ghost" size="sm" onClick={() => setLimit(limit + PAGE)}>
            {t('Show more ({{n}})', { n: found.length - limit })}
          </Button>
        </div>
      )}
      {history && (
        <VersionHistory siteId={siteId} type={history.type} itemKey={history.key} title={history.title} onClose={() => setHistory(null)} />
      )}
      {comparing && (
        <EnvironmentChanges
          siteId={siteId}
          env={env}
          item={{ type: comparing.type, key: comparing.key, version: comparing.ready || comparing.latest }}
          title={comparing.title}
          onClose={() => setComparing(null)}
        />
      )}
    </section>
  )
}

/** What an environment would change by getting a version. */
function EnvironmentChanges({ siteId, env, item, title, onClose }: {
  siteId: string
  env: Pick<SiteEnvironmentResponse, 'id' | 'name'>
  item: ContentItem
  title?: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  return (
    <Modal
      title={t('What changes on {{env}}', { env: env.name })}
      description={title || t('Untitled')}
      size="lg"
      onClose={onClose}
      dismissible
    >
      <VersionChanges siteId={siteId} item={item} base={{ environmentId: env.id }} environmentName={env.name} />
    </Modal>
  )
}

function PendingRow({ item, selected, onSelect, onHistory, onCompare }: {
  item: ContentChange
  selected: boolean
  onSelect: (checked: boolean) => void
  onHistory: () => void
  onCompare: () => void
}) {
  const { t } = useTranslation()
  const target = item.ready || item.latest
  const note = !item.ready
    ? reviewReasonLabel(t, item.reason)
    : item.ready < item.latest
      ? t('Version {{n}} is ready; the latest one still needs a review.', { n: item.ready })
      : ''
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <Checkbox
        aria-label={item.title || t('Untitled')}
        disabled={!item.ready}
        checked={selected}
        onChange={(event) => onSelect(event.target.checked)}
      />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <div className="min-w-0 flex-1 basis-56">
          <p className="break-words text-sm font-semibold text-card-foreground">{item.title || t('Untitled')}</p>
          <p className="text-xs text-muted-foreground">
            {contentTypeLabel(t, item.type)} · <span title={formatDateTime(item.updatedAt)}>{timeAgo(item.updatedAt)}</span>
            {item.updatedBy && ` · ${item.updatedBy}`}
          </p>
          {note && <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>}
        </div>
        {item.current ? (
          <span
            className="whitespace-nowrap text-sm tabular-nums text-muted-foreground"
            aria-label={t('From version {{from}} to version {{to}}', { from: item.current, to: target })}
          >
            v{item.current} → <strong className="font-semibold text-card-foreground">v{target}</strong>
          </span>
        ) : (
          <Badge size="sm" dot={false} variant="primary">{t('New here')} · v{target}</Badge>
        )}
      </div>
      <Button size="sm" variant="ghost" onClick={onCompare}>{t('View changes')}</Button>
      <Button size="sm" variant="ghost" onClick={onHistory}>{t('History')}</Button>
    </li>
  )
}

/** Every item, and the version each environment shows. */
export function AllContent({ siteId, environments }: { siteId: string; environments: SiteEnvironmentResponse[] }) {
  const { t } = useTranslation()
  const { data, isLoading, error, refetch } = useContentStatus(siteId)
  const [history, setHistory] = useState<ContentStatus | null>(null)
  const [comparing, setComparing] = useState<{ item: ContentStatus; env: SiteEnvironmentResponse } | null>(null)

  const columns: ClientDataTableColumn<ContentStatus>[] = [
    {
      key: 'title',
      header: t('Content'),
      value: (item) => item.title,
      render: (item) => (
        <span className="block max-w-xs whitespace-normal break-words">
          <NameCell title={item.title || t('Untitled')} detail={item.updatedBy && `${timeAgo(item.updatedAt)} · ${item.updatedBy}`} />
        </span>
      ),
    },
    { key: 'type', header: t('Type'), value: (item) => contentTypeLabel(t, item.type), render: (item) => contentTypeLabel(t, item.type) },
    { key: 'latest', header: t('Draft'), render: (item) => <span className="tabular-nums">v{item.latest}</span> },
    ...environments.map((env): ClientDataTableColumn<ContentStatus> => ({
      key: `env_${env.key.replace(/[^a-z0-9]/g, '_')}`,
      header: env.name,
      render: (item) => (
        <EnvironmentVersion
          version={item.environments[env.id]}
          latest={item.latest}
          onCompare={() => setComparing({ item, env })}
        />
      ),
    })),
    {
      key: 'actions',
      header: '',
      render: (item) => <Button size="sm" variant="ghost" onClick={() => setHistory(item)}>{t('History')}</Button>,
    },
  ]

  return (
    <>
      <ClientDataTable
        tableId="deployments.content"
        prefix="c."
        columns={columns}
        data={data ?? []}
        keyExtractor={idOf}
        loading={isLoading}
        error={!!error}
        onRetry={() => void refetch()}
        emptyMessage={t('There is no content yet.')}
        searchPlaceholder={t('Search content...')}
      />
      {history && (
        <VersionHistory siteId={siteId} type={history.type} itemKey={history.key} title={history.title} onClose={() => setHistory(null)} />
      )}
      {comparing && (
        <EnvironmentChanges
          siteId={siteId}
          env={comparing.env}
          item={{ type: comparing.item.type, key: comparing.item.key, version: comparing.item.latest }}
          title={comparing.item.title}
          onClose={() => setComparing(null)}
        />
      )}
    </>
  )
}

function EnvironmentVersion({ version, latest, onCompare }: { version?: number; latest: number; onCompare: () => void }) {
  const { t } = useTranslation()
  if (!version) return <span className="text-muted-foreground" title={t('It is not there')}>—</span>
  if (version === latest) {
    return (
      <span title={t('Latest version')}>
        <Badge size="sm" variant="success">v{version}</Badge>
      </span>
    )
  }
  return (
    <button
      type="button"
      className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      title={t('Older than the draft: see what the draft changes')}
      onClick={onCompare}
    >
      <Badge size="sm" variant="warning">v{version}</Badge>
    </button>
  )
}
