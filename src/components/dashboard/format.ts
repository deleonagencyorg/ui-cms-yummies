import i18n from '@/i18n'

const locale = () => (i18n.language === 'es' ? 'es' : 'en')

export const formatNumber = (value: number) => value.toLocaleString(locale(), { useGrouping: true })

export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000
    unit += 1
  }
  return `${value.toLocaleString(locale(), { maximumFractionDigits: value < 10 && unit > 0 ? 1 : 0 })} ${units[unit]}`
}

/** A date without time, in the user's own zone: "12 Dec" or "Fri, 12 December". */
export function formatDay(date: string, long = false): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(
    locale(),
    long ? { weekday: 'short', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' },
  )
}

export function localDate(iso: string): string {
  const date = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function formatSeconds(total: number): string {
  const minutes = Math.floor(total / 60)
  return minutes > 0 ? `${minutes} min ${total % 60} s` : `${total} s`
}
