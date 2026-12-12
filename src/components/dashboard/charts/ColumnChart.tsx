import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDay, formatNumber } from '../format'

export interface ColumnSeries {
  key: string
  label: string
  color: string
}

export interface ColumnDay {
  date: string
  values: number[]
  /** Drawn lighter: the value is not exact. */
  estimated?: boolean
}

interface ColumnChartProps {
  /** Names the chart for screen readers. */
  label: string
  series: ColumnSeries[]
  days: ColumnDay[]
  /** Said in the tooltip of an estimated day. */
  estimatedNote?: string
}

const HEIGHT = 190
const PAD = { top: 10, right: 4, bottom: 24, left: 30 }
const GAP = 2

/** Columns per day, stacked when there is more than one series. */
export function ColumnChart({ label, series, days, estimatedNote }: ColumnChartProps) {
  const { t } = useTranslation()
  const [frame, width] = useWidth()
  const [active, setActive] = useState<number | null>(null)

  const totals = days.map((day) => day.values.reduce((sum, value) => sum + value, 0))
  const ticks = niceTicks(Math.max(0, ...totals))
  const max = ticks[ticks.length - 1]
  const plotWidth = Math.max(0, width - PAD.left - PAD.right)
  const plotHeight = HEIGHT - PAD.top - PAD.bottom
  const band = plotWidth / days.length
  const barWidth = Math.max(1, Math.min(24, band - GAP))
  const y = (value: number) => PAD.top + plotHeight - (value / max) * plotHeight
  const labelEvery = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(plotWidth / 72))))

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (event.key === 'Escape') setActive(null)
    if (!step) return
    event.preventDefault()
    setActive((current) => Math.min(days.length - 1, Math.max(0, (current ?? (step > 0 ? -1 : days.length)) + step)))
  }

  const shown = active === null ? null : days[active]
  return (
    <div
      ref={frame}
      className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
      role="group"
      aria-label={`${label}. ${t('Use the left and right arrows to read each day.')}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
      onPointerLeave={() => setActive(null)}
    >
      <svg width={width} height={HEIGHT} className="block" aria-hidden="true">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--chart-grid)" shapeRendering="crispEdges" />
            <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={11} fill="var(--text-muted)" className="tabular-nums">
              {formatNumber(tick)}
            </text>
          </g>
        ))}
        {days.map((day, i) => {
          const x = PAD.left + i * band
          const top = day.values.reduce((last, value, s) => (value > 0 ? s : last), -1)
          const bars = day.values.map((value, s) => {
            if (value === 0) return null
            const below = day.values.slice(0, s).reduce((sum, v) => sum + v, 0)
            const bottomY = y(below) - (below > 0 ? GAP : 0)
            const height = Math.max(1.5, bottomY - y(below + value))
            return (
              <path
                key={series[s].key}
                d={column(x + (band - barWidth) / 2, bottomY - height, barWidth, height, s === top ? 4 : 0)}
                fill={series[s].color}
              />
            )
          })
          // The last label always fits: the ones too close to it are left out.
          const labeled = (days.length - 1 - i) % labelEvery === 0
          const labelX = x + band / 2
          return (
            <g key={day.date}>
              {i === active && <rect x={x} y={PAD.top} width={band} height={plotHeight} fill="var(--hover-bg)" />}
              <g opacity={day.estimated ? 0.4 : 1}>{bars}</g>
              {labeled && labelX > PAD.left + 12 && (
                <text
                  x={Math.min(labelX, width - PAD.right)}
                  y={HEIGHT - 6}
                  textAnchor={labelX + 22 > width ? 'end' : 'middle'}
                  fontSize={11}
                  fill="var(--text-muted)"
                >
                  {formatDay(day.date)}
                </text>
              )}
              <rect x={x} y={0} width={band} height={HEIGHT} fill="transparent" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} />
            </g>
          )
        })}
      </svg>
      <div aria-live="polite">
        {shown && active !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-max max-w-52 rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg"
            style={tooltipPosition(PAD.left + (active + 0.5) * band, width)}
          >
            <p className="mb-1 text-muted-foreground">{formatDay(shown.date, true)}</p>
            {series.map((item, s) => (
              <p key={item.key} className="flex items-center gap-2 text-muted-foreground">
                <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: item.color }} aria-hidden="true" />
                <strong className="text-sm text-card-foreground">{formatNumber(shown.values[s])}</strong> {item.label}
              </p>
            ))}
            {shown.estimated && estimatedNote && <p className="mt-1 text-muted-foreground">{estimatedNote}</p>}
          </div>
        )}
      </div>
    </div>
  )
}

export function ChartLegend({ items }: { items: { label: string; color: string; faded?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: item.color, opacity: item.faded ? 0.4 : 1 }} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

/** The same numbers as the chart, only for the days that have any. */
export function ColumnTable({ series, days, empty }: { series: ColumnSeries[]; days: ColumnDay[]; empty: string }) {
  const { t } = useTranslation()
  const rows = days.filter((day) => day.values.some((value) => value > 0)).reverse()
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>
  return (
    <div className="max-h-48 overflow-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="sticky top-0 bg-card py-1.5 font-medium">{t('Day')}</th>
            {series.map((item) => <th key={item.key} className="sticky top-0 bg-card py-1.5 pl-4 text-right font-medium">{item.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((day) => (
            <tr key={day.date} className="border-t border-border">
              <td className="py-1.5 text-muted-foreground">{formatDay(day.date, true)}</td>
              {day.values.map((value, s) => (
                <td key={series[s].key} className="py-1.5 pl-4 text-right tabular-nums text-card-foreground">{formatNumber(value)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A bar with a rounded top and a square base. */
function column(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height)
  return `M${x} ${y + height}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + width - r}Q${x + width} ${y} ${x + width} ${y + r}V${y + height}Z`
}

/** Whole, round numbers from 0 to just above the maximum. */
function niceTicks(max: number): number[] {
  const target = Math.max(max, 1) / 3
  const power = 10 ** Math.floor(Math.log10(target))
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= target) ?? 1)
  return Array.from({ length: Math.ceil(Math.max(max, 1) / step) + 1 }, (_, i) => i * step)
}

function tooltipPosition(x: number, width: number) {
  return x > width / 2 ? { right: width - x + 14 } : { left: x + 14 }
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}
