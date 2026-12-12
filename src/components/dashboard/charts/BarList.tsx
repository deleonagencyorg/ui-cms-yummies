import { formatNumber } from '../format'

/** Horizontal bars from the same start, longest first. */
export function BarList({ items, label }: { items: { key: string; label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...items.map((item) => item.value))
  return (
    <ul aria-label={label} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-sm">
      {items.map((item) => (
        <li key={item.key} className="contents">
          <span className="text-muted-foreground">{item.label}</span>
          <span className="flex items-center gap-2">
            <span
              className="h-3.5 min-w-1 rounded-r"
              style={{ width: `calc((100% - 3.5rem) * ${item.value / max})`, background: 'var(--chart-main)' }}
              aria-hidden="true"
            />
            <span className="font-semibold text-card-foreground">{formatNumber(item.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
