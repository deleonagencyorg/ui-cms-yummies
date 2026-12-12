import type { ContentItem } from '@/actions/content'

/**
 * Connects a form with the environments ticked in it.
 *
 * The API answers every save with the versions it created. They arrive here from
 * axios and go to the form that is open, which may send them to its environments.
 * The forms keep saving as always.
 */
export interface DeployForm {
  types: string[]
  itemKey?: string
  /** Tells apart forms of the same type that share a page. */
  formKey?: string
  siteId: string
  environments: Array<{ id: string; name: string }>
  /**
   * For forms that share a page: true only while this one saves. Dialogs leave it
   * out, because just one is open.
   */
  saving?: boolean
}

export interface SavedBatch {
  siteId: string
  environments: Array<{ id: string; name: string }>
  items: ContentItem[]
}

interface Entry {
  form: DeployForm
  batch: SavedBatch | null
  timer?: number
}

const entries = new Map<symbol, Entry>()
const listeners = new Set<() => void>()
let onBatch: (batch: SavedBatch) => void = () => {}
let onSaved: (recorded: boolean) => void = () => {}

// A form can save several items one after another: send them together.
const QUIET_MS = 400

export function setSavedVersionsHandler(handlers: {
  onBatch: (batch: SavedBatch) => void
  onSaved: (recorded: boolean) => void
}) {
  onBatch = handlers.onBatch
  onSaved = handlers.onSaved
  return () => {
    onBatch = () => {}
    onSaved = () => {}
  }
}

export function updateDeployForm(id: symbol, form: DeployForm) {
  const entry = entries.get(id)
  if (entry) {
    entry.form = form
    if (entry.batch && form.saving === false) flush(entry)
  } else {
    entries.set(id, { form, batch: null })
  }
  listeners.forEach((listener) => listener())
}

export function removeDeployForm(id: symbol) {
  // A batch that is waiting keeps its own timer and is still sent.
  entries.delete(id)
  listeners.forEach((listener) => listener())
}

export function subscribeDeployForms(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Names of the environments ticked in the open form, or null when it has no choice. */
export function tickedEnvironments(type: string, itemKey?: string, formKey?: string): string | null {
  const entry = findEntry(
    (form) => form.types.includes(type) && form.itemKey === itemKey && form.formKey === formKey,
  )
  return entry ? entry.form.environments.map((env) => env.name).join(', ') : null
}

function findEntry(matches: (form: DeployForm) => boolean): Entry | undefined {
  return [...entries.values()].reverse().find((entry) => matches(entry.form))
}

function flush(entry: Entry) {
  window.clearTimeout(entry.timer)
  const batch = entry.batch
  entry.batch = null
  if (batch) onBatch(batch)
}

export function collectSavedVersions(headers: unknown) {
  const read = (name: string) => {
    const value = (headers as Record<string, unknown> | undefined)?.[name]
    return typeof value === 'string' ? value : ''
  }
  if (read('x-content-version-error')) onSaved(false)
  const raw = read('x-content-version')
  if (!raw) return
  onSaved(true)

  for (const part of raw.split(',')) {
    const [type, key, version] = part.split(':')
    if (!type || !key || !Number(version)) continue
    const item: ContentItem = { type, key: decodeURIComponent(key), version: Number(version) }
    const entry = findEntry(
      (form) =>
        form.saving !== false && form.types.includes(item.type) && (!form.itemKey || form.itemKey === item.key),
    )
    if (!entry || entry.form.environments.length === 0) continue

    entry.batch ??= { siteId: entry.form.siteId, environments: entry.form.environments, items: [] }
    entry.batch.items = [
      ...entry.batch.items.filter((saved) => saved.type !== item.type || saved.key !== item.key),
      item,
    ]
    window.clearTimeout(entry.timer)
    // Forms with `saving` are sent when they finish; the timer covers the ones that
    // leave the page first.
    entry.timer = window.setTimeout(() => flush(entry), entry.form.saving ? 5000 : QUIET_MS)
  }
}
