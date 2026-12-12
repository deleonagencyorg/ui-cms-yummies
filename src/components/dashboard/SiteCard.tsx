import { useTranslation } from 'react-i18next'
import type { DashboardSite } from '@/actions/dashboard'
import { timeAgo } from '@/components/deployments/format'
import { Button } from '@/shared/components/atoms/button'
import { Sparkline } from './charts/Sparkline'
import { formatBytes, formatNumber } from './format'
import { MoodPop } from './MoodPop'
import { siteMood, type Mood } from './siteMood'

const MOOD_TEXT: Record<Mood, string> = {
  happy: 'text-success',
  waiting: 'text-warning',
  building: 'text-accent-ink',
  worried: 'text-danger',
  asleep: 'text-muted-foreground',
}

interface SiteCardProps {
  site: DashboardSite
  days: number
  selected: boolean
  onEdit: () => void
  onDeployments: () => void
}

export function SiteCard({ site, days, selected, onEdit, onDeployments }: SiteCardProps) {
  const { t } = useTranslation()
  const { mood, text } = siteMood(t, site)
  return (
    <article
      aria-label={site.name}
      className={`flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 ${selected ? 'border-primary' : 'border-border'}`}
    >
      <header className="flex items-center gap-3">
        <MoodPop mood={mood} className="h-14 w-11 shrink-0" />
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-card-foreground" title={site.name}>{site.name}</h3>
          <a
            href={`https://${site.domain.replace(/^https?:\/\//, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-xs text-muted-foreground hover:underline"
          >
            {site.domain}
          </a>
          <p className={`mt-1 text-xs font-semibold ${MOOD_TEXT[mood]}`}>{text}</p>
        </div>
      </header>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <Fact label={t('Content items')} value={formatNumber(site.items)} />
        <Fact label={t('Files')} value={formatNumber(site.files)} title={formatBytes(site.storageBytes)} />
        <Fact label={t('Space')} value={formatBytes(site.storageBytes)} />
      </dl>

      <div>
        <Sparkline values={site.trend} />
        <p className="mt-1.5 text-xs text-muted-foreground">
          {site.changes === 1 ? t('1 item changed in {{days}} days', { days }) : t('{{n}} items changed in {{days}} days', { n: formatNumber(site.changes), days })}
          {site.contentUpdatedAt && <> · {t('last {{when}}', { when: timeAgo(site.contentUpdatedAt) })}</>}
        </p>
      </div>

      <footer className="mt-auto flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={onEdit} aria-label={t('Edit the content of {{site}}', { site: site.name })}>
          {t('Edit content')}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDeployments} aria-label={t('Deployments of {{site}}', { site: site.name })}>
          {t('Deployments')}
        </Button>
      </footer>
    </article>
  )
}

function Fact({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="flex flex-col-reverse rounded-xl bg-muted px-1.5 py-2" title={title}>
      <dt className="text-[11px] leading-tight text-muted-foreground">{label}</dt>
      <dd className="text-sm font-bold text-card-foreground">{value}</dd>
    </div>
  )
}
