import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ContentChange, ContentStatus } from '@/actions/content'
import type { SiteEnvironmentResponse } from '@/actions/site-environments'
import { timeAgo } from '@/components/deployments/format'
import { useContentChanges, useContentStatus } from '@/queries/content'
import { Button } from '@/shared/components/atoms/button'
import { Checkbox } from '@/shared/components/atoms/checkbox'
import { useContentDeploy } from './ContentDeployProvider'
import { contentTypeLabel, reviewReasonLabel } from './labels'
import { VersionBadges } from './VersionBadges'
import { VersionHistory } from './VersionHistory'

const PAGE = 50
const idOf = (item: Pick<ContentStatus, 'type' | 'key'>) => `${item.type}:${item.key}`

/** What each environment still has to receive, and the history of every item. */
export function ContentPanel({ siteId, environments }: { siteId: string; environments: SiteEnvironmentResponse[] }) {
  const { t } = useTranslation()
  const production = environments.find((env) => env.kind === 'production') ?? environments[0]
  const [envId, setEnvId] = useState(production?.id ?? '')
  const env = environments.find((item) => item.id === envId)

  return (
    <div className="bg-card rounded-lg shadow-lg border border-border p-6">
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h3 className="text-lg font-semibold text-card-foreground">{t('Content')}</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {env
              ? t('Saved changes that {{env}} does not show yet.', { env: env.name })
              : t('All the content of the site and the version each environment shows.')}
          </p>
        </div>
        <select
          value={envId}
          onChange={(event) => setEnvId(event.target.value)}
          aria-label={t('Content')}
          className="px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {environments.map((item) => (
            <option key={item.id} value={item.id}>{t('Pending for {{env}}', { env: item.name })}</option>
          ))}
          <option value="">{t('All content')}</option>
        </select>
      </div>
      {env ? (
        <PendingChanges key={env.id} siteId={siteId} env={env} environments={environments} />
      ) : (
        <AllContent siteId={siteId} environments={environments} />
      )}
    </div>
  )
}

function PendingChanges({ siteId, env, environments }: {
  siteId: string
  env: SiteEnvironmentResponse
  environments: SiteEnvironmentResponse[]
}) {
  const { t } = useTranslation()
  const { data, isLoading, error } = useContentChanges(siteId, env.id)
  const { deploy, isDeploying } = useContentDeploy()
  const [selected, setSelected] = useState<string[]>([])
  const ready = data?.filter((item) => item.ready > 0) ?? []
  // After sending, items leave the list: ignore their old selection.
  const chosen = ready.filter((item) => selected.includes(idOf(item)))

  return (
    <ContentList
      siteId={siteId}
      environments={environments}
      items={data}
      loading={isLoading}
      failed={!!error}
      empty={t('{{env}} is up to date with every saved change.', { env: env.name })}
      header={
        ready.length > 0 && (
          <div className="flex items-center justify-between gap-3 flex-wrap rounded-lg bg-secondary/50 px-4 py-3">
            <Checkbox
              label={t('Select all that are ready ({{n}})', { n: ready.length })}
              checked={chosen.length === ready.length}
              indeterminate={chosen.length > 0 && chosen.length < ready.length}
              onChange={() => setSelected(chosen.length === ready.length ? [] : ready.map(idOf))}
            />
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
              {t('Send {{n}} to {{env}}', { n: chosen.length, env: env.name })}
            </Button>
          </div>
        )
      }
      renderSelect={(item) => {
        const change = item as ContentChange
        return (
          <Checkbox
            aria-label={item.title}
            disabled={!change.ready}
            checked={chosen.includes(change)}
            onChange={(event) =>
              setSelected((list) => (event.target.checked ? [...list, idOf(item)] : list.filter((id) => id !== idOf(item))))
            }
          />
        )
      }}
      renderNote={(item) => {
        const change = item as ContentChange
        if (!change.ready) return reviewReasonLabel(t, change.reason)
        return change.ready < change.latest
          ? t('Version {{n}} is ready; the latest one still needs a review.', { n: change.ready })
          : ''
      }}
    />
  )
}

function AllContent({ siteId, environments }: { siteId: string; environments: SiteEnvironmentResponse[] }) {
  const { t } = useTranslation()
  const { data, isLoading, error } = useContentStatus(siteId)
  return (
    <ContentList
      siteId={siteId}
      environments={environments}
      items={data}
      loading={isLoading}
      failed={!!error}
      empty={t('There is no content yet.')}
    />
  )
}

function ContentList({ siteId, environments, items, loading, failed, empty, header, renderSelect, renderNote }: {
  siteId: string
  environments: SiteEnvironmentResponse[]
  items: ContentStatus[] | undefined
  loading: boolean
  failed: boolean
  empty: string
  header?: React.ReactNode
  renderSelect?: (item: ContentStatus) => React.ReactNode
  renderNote?: (item: ContentStatus) => string
}) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [history, setHistory] = useState<ContentStatus | null>(null)

  const found = useMemo(() => {
    const text = search.trim().toLowerCase()
    return (items ?? [])
      .filter((item) => !text || `${item.title} ${contentTypeLabel(t, item.type)}`.toLowerCase().includes(text))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }, [items, search, t])

  if (loading) return <p className="text-muted-foreground">{t('Loading...')}</p>
  if (failed) return <p className="text-red-500">{t('Could not load the content')}</p>
  if (!items?.length) return <p className="text-center py-8 text-muted-foreground">{empty}</p>

  return (
    <div className="space-y-4">
      {items.length > 10 && (
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setLimit(PAGE)
          }}
          placeholder={t('Search content...')}
          className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
      )}
      {header}
      <ul className="divide-y divide-border">
        {found.slice(0, limit).map((item) => {
          const note = renderNote?.(item)
          return (
            <li key={idOf(item)} className="flex items-start gap-3 py-3">
              {renderSelect && <span className="pt-0.5">{renderSelect(item)}</span>}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-medium text-card-foreground break-words">
                  {item.title || t('Untitled')}
                  <span className="ml-2 font-normal text-muted-foreground">{contentTypeLabel(t, item.type)}</span>
                </p>
                <VersionBadges status={item} environments={environments} />
                <p className="text-xs text-muted-foreground">
                  {timeAgo(item.updatedAt)}{item.updatedBy && ` · ${item.updatedBy}`}{note && ` · ${note}`}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setHistory(item)}>{t('History')}</Button>
            </li>
          )
        })}
      </ul>
      {found.length === 0 && <p className="text-center text-sm text-muted-foreground">{t('Nothing matches your search.')}</p>}
      {found.length > limit && (
        <Button variant="ghost" onClick={() => setLimit(limit + PAGE)}>
          {t('Show more ({{n}})', { n: found.length - limit })}
        </Button>
      )}
      {history && (
        <VersionHistory
          siteId={siteId}
          type={history.type}
          itemKey={history.key}
          title={history.title}
          onClose={() => setHistory(null)}
        />
      )}
    </div>
  )
}
