import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { ContentDiff, ContentItem, DiffBase, DiffRow, FieldChange, TableDiff } from '@/actions/content'
import { formatDateTime } from '@/components/deployments/format'
import { useContentDiff } from '@/queries/content'
import { Badge } from '@/shared/components/atoms/badge'
import { Skeleton } from '@/shared/components/atoms/skeleton'
import { fieldLabel, mainTable, tableLabel } from './fieldLabels'
import { diffLists, diffWords, htmlToText, looksLikeHtml, type DiffPart } from './textDiff'

interface Props {
  siteId: string
  item: ContentItem
  /** Without it, the version is compared with the one before. */
  base?: DiffBase
  /** Name of the environment in `base`, to say that it does not have the item yet. */
  environmentName?: string
}

/** Names of the files and items that the values point at. */
const Names = createContext<Pick<ContentDiff, 'media' | 'refs'>>({ media: {}, refs: {} })

const ADDED = 'rounded bg-success-soft px-0.5 text-success no-underline'
const REMOVED = 'rounded bg-danger-soft px-0.5 text-danger line-through'

/** What changed between two versions of an item, value by value. */
export function VersionChanges({ siteId, item, base, environmentName }: Props) {
  const { t } = useTranslation()
  const { data, isLoading, error } = useContentDiff(siteId, item, base)

  if (isLoading) return <Skeleton variant="rectangular" height={96} />
  if (error || !data) {
    return <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t('Could not load the changes')}</p>
  }

  const table = mainTable(data.type)
  const empty = data.fields.length === 0 && data.tables.length === 0
  return (
    <Names.Provider value={data}>
      <div className="flex flex-col gap-4 text-sm">
        <p className="text-xs text-muted-foreground">
          {data.from === 0
            ? environmentName
              ? t('{{env}} does not have it yet: everything in version {{n}} is new there.', { env: environmentName, n: data.to })
              : t('Version {{n}} has nothing older to compare with: everything in it is new.', { n: data.to })
            : data.from > data.to
              ? t('Going back from version {{from}} to version {{to}}', { from: data.from, to: data.to })
              : t('From version {{from}} to version {{to}}', { from: data.from, to: data.to })}
        </p>
        {empty && <p className="text-muted-foreground">{t('Both versions show the same content.')}</p>}
        {data.fields.length > 0 && <FieldList table={table} fields={data.fields} />}
        {data.tables.map((rows) => (
          <RowsDiff key={rows.table} diff={rows} />
        ))}
      </div>
    </Names.Provider>
  )
}

function FieldList({ table, fields }: { table: string; fields: FieldChange[] }) {
  const { t } = useTranslation()
  return (
    <dl className="flex flex-col divide-y divide-border">
      {fields.map((field) => (
        <div key={field.field} className="grid gap-1 py-2 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-4">
          <dt className="break-words font-medium text-card-foreground">{fieldLabel(t, table, field.field)}</dt>
          <dd className="min-w-0">
            <ValueChange before={field.before} after={field.after} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function RowsDiff({ diff }: { diff: TableDiff }) {
  const { t } = useTranslation()
  const names = useContext(Names)
  const title = (row: { position: number; label: string }, values?: Record<string, unknown>) => {
    const named = Object.values(values ?? {}).map((value) => (typeof value === 'string' ? names.refs[value] : undefined)).find(Boolean)
    return row.label || named || t('Row {{n}}', { n: row.position })
  }
  return (
    <section className="rounded-lg border border-border">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <h4 className="font-semibold text-card-foreground">{tableLabel(t, diff.table)}</h4>
        {diff.added.length > 0 && <Badge size="sm" variant="success" dot={false}>{t('Added: {{n}}', { n: diff.added.length })}</Badge>}
        {diff.removed.length > 0 && <Badge size="sm" variant="error" dot={false}>{t('Removed: {{n}}', { n: diff.removed.length })}</Badge>}
        {diff.changed.length > 0 && <Badge size="sm" variant="warning" dot={false}>{t('Edited: {{n}}', { n: diff.changed.length })}</Badge>}
        {diff.reordered && <Badge size="sm" dot={false}>{t('Order changed')}</Badge>}
      </header>
      <ul className="divide-y divide-border">
        {diff.changed.map((row) => (
          <li key={`changed-${row.position}`} className="px-3 py-2">
            <RowTitle tone="changed" position={row.position}>{title(row)}</RowTitle>
            <div className="mt-2">
              <FieldList table={diff.table} fields={row.fields} />
            </div>
          </li>
        ))}
        {diff.added.map((row) => (
          <WholeRow key={`added-${row.position}`} table={diff.table} row={row} tone="added" title={title(row, row.values)} />
        ))}
        {diff.removed.map((row) => (
          <WholeRow key={`removed-${row.position}`} table={diff.table} row={row} tone="removed" title={title(row, row.values)} />
        ))}
      </ul>
    </section>
  )
}

type Tone = 'added' | 'removed' | 'changed'

function RowTitle({ tone, position, children }: { tone: Tone; position: number; children: ReactNode }) {
  const { t } = useTranslation()
  const word = tone === 'added' ? t('Added') : tone === 'removed' ? t('Removed') : t('Edited')
  const variant = tone === 'added' ? 'success' : tone === 'removed' ? 'error' : 'warning'
  return (
    <p className="flex flex-wrap items-center gap-2">
      <Badge size="sm" variant={variant} dot={false}>{word}</Badge>
      <span className="min-w-0 break-words font-medium text-card-foreground">{children}</span>
      <span className="text-xs text-muted-foreground">{t('Position {{n}}', { n: position })}</span>
    </p>
  )
}

/** A row that came or went: its values, with nothing to compare them to. */
function WholeRow({ table, row, tone, title }: { table: string; row: DiffRow; tone: Tone; title: string }) {
  const { t } = useTranslation()
  const values = Object.entries(row.values).sort(([a], [b]) => a.localeCompare(b))
  return (
    <li className="px-3 py-2">
      <RowTitle tone={tone} position={row.position}>{title}</RowTitle>
      {values.length > 0 && (
        <dl className="mt-2 flex flex-col gap-1">
          {values.map(([column, value]) => (
            <div key={column} className="grid gap-1 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-4">
              <dt className="break-words text-muted-foreground">{fieldLabel(t, table, column)}</dt>
              <dd className="min-w-0"><Value value={value} /></dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  )
}

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === '' ||
  (Array.isArray(value) && value.length === 0) ||
  (typeof value === 'object' && !Array.isArray(value) && Object.keys(value as object).length === 0)

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const IMAGE_URL = /^(https?:)?\/\/\S+\.(png|jpe?g|webp|gif|svg|avif)(\?\S*)?$/i
const URL_LIKE = /^(https?:)?\/\/\S+$/i
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/
const COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i

/** Text is compared word by word when it is long enough to hide a small change. */
const isProse = (value: unknown): value is string =>
  typeof value === 'string' && !UUID.test(value) && !URL_LIKE.test(value) && !ISO_DATE.test(value) && (value.length > 40 || looksLikeHtml(value))

function ValueChange({ before, after }: { before: unknown; after: unknown }) {
  const { t } = useTranslation()
  if (Array.isArray(before) || Array.isArray(after)) {
    return <ListChange before={Array.isArray(before) ? before : []} after={Array.isArray(after) ? after : []} />
  }
  if ((isProse(before) || isProse(after)) && (typeof before === 'string' || isBlank(before)) && (typeof after === 'string' || isBlank(after))) {
    return <TextChange before={typeof before === 'string' ? before : ''} after={typeof after === 'string' ? after : ''} />
  }
  if (isBlank(before)) {
    return <span className={ADDED}><span className="sr-only">{t('Added')}: </span><Value value={after} /></span>
  }
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <del className={REMOVED}><span className="sr-only">{t('Before')}: </span><Value value={before} /></del>
      <span aria-hidden="true" className="text-muted-foreground">→</span>
      {isBlank(after) ? (
        <em className="text-muted-foreground">{t('Empty')}</em>
      ) : (
        <ins className={ADDED}><span className="sr-only">{t('After')}: </span><Value value={after} /></ins>
      )}
    </span>
  )
}

function TextChange({ before, after }: { before: string; after: string }) {
  const { t } = useTranslation()
  const html = looksLikeHtml(before) || looksLikeHtml(after)
  const [old, current] = useMemo(() => (html ? [htmlToText(before), htmlToText(after)] : [before, after]), [html, before, after])
  const parts = useMemo(() => diffWords(old, current), [old, current])

  if (old === current) return <p className="text-muted-foreground">{t('Only the formatting changed, not the text.')}</p>
  if (!parts) {
    return (
      <div className="flex flex-col gap-2">
        <p className={`whitespace-pre-wrap break-words ${REMOVED}`}>{old}</p>
        <p className={`whitespace-pre-wrap break-words ${ADDED}`}>{current}</p>
      </div>
    )
  }
  return (
    <p className="whitespace-pre-wrap break-words text-card-foreground">
      {parts.map((part, index) =>
        part.kind === 'same' ? (
          <span key={index}>{part.value}</span>
        ) : part.kind === 'added' ? (
          <ins key={index} className={ADDED}>{part.value}</ins>
        ) : (
          <del key={index} className={REMOVED}>{part.value}</del>
        ),
      )}
    </p>
  )
}

/** Lists of values (ingredients, steps, tags, gallery): which entries came and went. */
function ListChange({ before, after }: { before: unknown[]; after: unknown[] }) {
  const { t } = useTranslation()
  const parts = useMemo(() => {
    const text = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value))
    const found = diffLists(before, after, (a, b) => text(a) === text(b))
    if (!found) return null
    // Entries that went and came at the same place are one entry that was edited.
    const out: Array<DiffPart<unknown> | { kind: 'edited'; before: string; after: string }> = []
    for (let i = 0; i < found.length; ) {
      let gone = i
      while (gone < found.length && found[gone].kind === 'removed') gone++
      let came = gone
      while (came < found.length && found[came].kind === 'added') came++
      const pairs = Math.min(gone - i, came - gone)
      if (pairs === 0) {
        out.push(found[i++])
        continue
      }
      for (let k = 0; k < pairs; k++) {
        const old = found[i + k].value
        const current = found[gone + k].value
        if (typeof old === 'string' && typeof current === 'string') out.push({ kind: 'edited', before: old, after: current })
        else out.push(found[i + k], found[gone + k])
      }
      out.push(...found.slice(i + pairs, gone), ...found.slice(gone + pairs, came))
      i = came
    }
    return out
  }, [before, after])

  if (!parts) return <span className="text-muted-foreground">{t('{{before}} entries before, {{after}} now', { before: before.length, after: after.length })}</span>
  if (parts.length === 0) return <em className="text-muted-foreground">{t('Empty')}</em>
  return (
    <ol className="flex flex-col gap-1">
      {parts.map((part, index) => (
        <li key={index} className="flex min-w-0 gap-2">
          <span aria-hidden="true" className="w-3 shrink-0 text-center text-muted-foreground">
            {part.kind === 'added' ? '+' : part.kind === 'removed' ? '−' : part.kind === 'edited' ? '~' : '·'}
          </span>
          {part.kind === 'edited' ? (
            <span className="min-w-0"><span className="sr-only">{t('Edited')}: </span><TextChange before={part.before} after={part.after} /></span>
          ) : part.kind === 'same' ? (
            <span className="min-w-0 text-muted-foreground"><Value value={part.value} /></span>
          ) : part.kind === 'added' ? (
            <ins className={`min-w-0 ${ADDED}`}><span className="sr-only">{t('Added')}: </span><Value value={part.value} /></ins>
          ) : (
            <del className={`min-w-0 ${REMOVED}`}><span className="sr-only">{t('Removed')}: </span><Value value={part.value} /></del>
          )}
        </li>
      ))}
    </ol>
  )
}

/** One value, the way a person would recognise it. */
function Value({ value }: { value: unknown }) {
  const { t } = useTranslation()
  const { media, refs } = useContext(Names)
  if (isBlank(value)) return <em className="text-muted-foreground">{t('Empty')}</em>
  if (typeof value === 'boolean') return <>{value ? t('Yes') : t('No')}</>
  if (typeof value === 'number') return <>{value}</>
  if (typeof value === 'string') {
    const file = media[value]
    if (file) return <FileValue url={file.url} thumbnail={file.thumbnailUrl || (file.fileType === 'image' ? file.url : '')} name={file.fileName} />
    if (refs[value]) return <>{refs[value]}</>
    if (IMAGE_URL.test(value)) return <FileValue url={value} thumbnail={value} name={decodeURIComponent(value.split(/[?#]/)[0].split('/').pop() || value)} />
    if (URL_LIKE.test(value)) {
      return <a href={value} target="_blank" rel="noopener noreferrer" className="break-all underline">{value}</a>
    }
    if (ISO_DATE.test(value) && !Number.isNaN(Date.parse(value))) return <>{formatDateTime(value)}</>
    if (COLOR.test(value)) {
      return (
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm border border-border" style={{ backgroundColor: value }} />
          {value}
        </span>
      )
    }
    if (UUID.test(value)) return <span title={value}>{t('Item without a name')}</span>
    return <span className="whitespace-pre-wrap break-words">{looksLikeHtml(value) ? htmlToText(value) : value}</span>
  }
  return <code className="whitespace-pre-wrap break-all text-xs">{JSON.stringify(value, null, 2)}</code>
}

function FileValue({ url, thumbnail, name }: { url: string; thumbnail: string; name: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-2 align-middle no-underline">
      {thumbnail && <img src={thumbnail} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded border border-border bg-background object-cover" />}
      <span className="min-w-0 break-all underline">{name}</span>
    </a>
  )
}
