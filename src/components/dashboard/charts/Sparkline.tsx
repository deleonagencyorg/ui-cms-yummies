/** The shape of a trend, without axes. The number beside it says how much. */
export function Sparkline({ values, className = '' }: { values: number[]; className?: string }) {
  const width = 100
  const height = 28
  const points = group(values, 30)
  const max = Math.max(1, ...points)
  const at = (value: number, i: number) =>
    [(i / Math.max(1, points.length - 1)) * width, height - 2 - (value / max) * (height - 5)] as const
  const line = points.map((value, i) => at(value, i).map((n) => n.toFixed(1)).join(' ')).join('L')
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={`block h-7 w-full ${className}`} aria-hidden="true">
      <path d={`M0 ${height}L${line}L${width} ${height}Z`} fill="var(--chart-main)" opacity={0.1} />
      <path d={`M${line}`} fill="none" stroke="var(--chart-main)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Adds neighbours together so that a long range stays readable. */
function group(values: number[], limit: number) {
  const size = Math.ceil(values.length / limit)
  if (size <= 1) return values
  const out: number[] = []
  for (let end = values.length; end > 0; end -= size) {
    out.unshift(values.slice(Math.max(0, end - size), end).reduce((sum, value) => sum + value, 0))
  }
  return out
}
