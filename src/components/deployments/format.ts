import i18n from '@/i18n'

/** "5 min ago" / "hace 5 min" in the UI language. */
export function timeAgo(iso?: string): string {
  if (!iso) return ''
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(i18n.language === 'es' ? 'es' : 'en', { numeric: 'auto', style: 'short' })
  const abs = Math.abs(seconds)
  if (abs < 60) return rtf.format(seconds, 'second')
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour')
  return rtf.format(Math.round(seconds / 86400), 'day')
}

export function formatDateTime(iso?: string): string {
  if (!iso) return ''
  return new Date(iso).toLocaleString(i18n.language === 'es' ? 'es' : 'en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(i18n.language === 'es' ? 'es' : 'en', { timeStyle: 'short' })
}

export const isPast = (iso: string) => new Date(iso).getTime() <= Date.now()

export function formatDuration(startIso: string, endIso?: string): string {
  if (!endIso) return ''
  const total = Math.max(0, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
}
