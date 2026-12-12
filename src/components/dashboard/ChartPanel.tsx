import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/atoms/button'
import { ChartLegend, ColumnChart, ColumnTable, type ColumnDay, type ColumnSeries } from './charts/ColumnChart'
import { Panel } from './Panel'

interface ChartPanelProps {
  title: string
  description?: ReactNode
  series: ColumnSeries[]
  days: ColumnDay[]
  /** Shown instead of the chart when every day is zero. */
  empty: string
  estimatedLabel?: string
}

export function ChartPanel({ title, description, series, days, empty, estimatedLabel }: ChartPanelProps) {
  const { t } = useTranslation()
  const [asTable, setAsTable] = useState(false)
  const hasData = days.some((day) => day.values.some((value) => value > 0))
  const hasEstimates = !!estimatedLabel && days.some((day) => day.estimated && day.values.some((value) => value > 0))
  const legend = [
    ...(series.length > 1 || hasEstimates ? series.map(({ label, color }) => ({ label, color })) : []),
    ...(hasEstimates ? [{ label: estimatedLabel, color: series[0].color, faded: true }] : []),
  ]

  return (
    <Panel
      title={title}
      description={description}
      actions={hasData && (
        <Button size="sm" variant="ghost" className="-mr-2 -mt-1 shrink-0" onClick={() => setAsTable(!asTable)}>
          {asTable ? t('See chart') : t('See table')}
        </Button>
      )}
    >
      {!hasData ? (
        <p className="grid min-h-40 flex-1 place-items-center text-center text-sm text-muted-foreground">{empty}</p>
      ) : asTable ? (
        <ColumnTable series={series} days={days} empty={empty} />
      ) : (
        <>
          <ColumnChart label={title} series={series} days={days} estimatedNote={estimatedLabel} />
          {legend.length > 0 && <ChartLegend items={legend} />}
        </>
      )}
    </Panel>
  )
}
