import { lazy, Suspense, useRef, useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import type { DashboardDays, DashboardResponse } from '@/actions/dashboard'
import { contentTypeLabel } from '@/components/content-deploy/labels'
import { ActivityFeed } from '@/components/dashboard/ActivityFeed'
import { ChartPanel } from '@/components/dashboard/ChartPanel'
import { BarList } from '@/components/dashboard/charts/BarList'
import '@/components/dashboard/dashboard.css'
import { formatBytes, formatDay, formatNumber, formatSeconds, localDate } from '@/components/dashboard/format'
import { MoodPop } from '@/components/dashboard/MoodPop'
import { Panel } from '@/components/dashboard/Panel'
import { SiteCard } from '@/components/dashboard/SiteCard'
import { siteMood } from '@/components/dashboard/siteMood'
import Layout from '@/components/Layout'
import { useAuth } from '@/contexts/AuthContext'
import { useSite } from '@/contexts/SiteContext'
import { useSiteModules } from '@/lib/siteModules'
import { useDashboard } from '@/queries/dashboard'
import { Button } from '@/shared/components/atoms/button'
import { DeployIcon, EditIcon, MultimediaIcon, PagesIcon, SitesIcon } from '@/shared/components/atoms/icons'
import { Skeleton } from '@/shared/components/atoms/skeleton'
import { EmptyState } from '@/shared/components/molecules/empty_state'
import { PageHeader } from '@/shared/components/molecules/page_header'
import { Segmented } from '@/shared/components/molecules/segmented'
import { StatCard } from '@/shared/components/molecules/stat_card'

// Only this page draws diagrams, and not before there is something to draw.
const SitesFlow = lazy(() => import('@/components/dashboard/SitesFlow'))

const RANGES = ['7', '30', '90'] as const

const SHORTCUTS: { path: string; label: string }[] = [
  { path: '/home-content', label: 'Home page' },
  { path: '/about-us', label: 'About us' },
  { path: '/pages', label: 'nav.pages' },
  { path: '/products', label: 'nav.products' },
  { path: '/product-categories', label: 'nav.productCategories' },
  { path: '/recipes', label: 'nav.recipes' },
  { path: '/news', label: 'nav.news' },
  { path: '/health', label: 'nav.health' },
  { path: '/descubrenos', label: 'nav.descubrenos' },
  { path: '/gallery', label: 'nav.gallery' },
  { path: '/promotions', label: 'nav.promotions' },
  { path: '/franchises', label: 'nav.franchises' },
  { path: '/not-found-page', label: 'Page not found' },
  { path: '/footer', label: 'nav.footer' },
  { path: '/navigation', label: 'nav.navigation' },
  { path: '/social-media', label: 'nav.socialMedia' },
  { path: '/top-messages', label: 'nav.topMessages' },
  { path: '/contact', label: 'nav.contact' },
  { path: '/messages', label: 'Messages and forms' },
  { path: '/modals', label: 'nav.modals' },
  { path: '/multimedia', label: 'nav.multimedia' },
]

export default function Dashboard() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { selectedSiteId, setSelectedSiteId } = useSite()
  const { selectedSite, isPathEnabled } = useSiteModules()
  const [range, setRange] = useState<(typeof RANGES)[number]>('30')
  const { data, isError, isPlaceholderData, refetch } = useDashboard(Number(range) as DashboardDays)
  const shortcuts = useRef<HTMLElement>(null)

  const editSite = (siteId: string) => {
    setSelectedSiteId(siteId)
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // After the shortcuts of the chosen site are on the page.
    requestAnimationFrame(() => {
      shortcuts.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' })
      shortcuts.current?.focus({ preventScroll: true })
    })
  }
  const openDeployments = (siteId: string) => {
    setSelectedSiteId(siteId)
    navigate('/deployments')
  }

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <PageHeader
          title={greeting(t, user?.name)}
          description={data ? summary(t, data) : t('How all the sites are doing')}
          actions={
            <Segmented
              label={t('Period')}
              value={range}
              onChange={setRange}
              options={RANGES.map((value) => ({ value, label: t('{{n}} days', { n: value }) }))}
            />
          }
        />

        {!data ? (
          isError ? (
            <EmptyState
              title={t('The dashboard could not be loaded.')}
              action={<Button variant="secondary" onClick={() => refetch()}>{t('Try again')}</Button>}
            />
          ) : (
            <LoadingDashboard />
          )
        ) : (
          <div className={`flex flex-col gap-6 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`} aria-busy={isPlaceholderData}>
            <Totals data={data} />

            {data.sites.length === 0 ? (
              <EmptyState
                icon={<SitesIcon />}
                title={t('There are no sites yet')}
                action={<Link to="/sites" className="text-sm font-semibold text-accent-ink hover:underline">{t('nav.sites')}</Link>}
              />
            ) : (
              <section aria-label={t('nav.sites')} className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
                {data.sites.map((site) => (
                  <SiteCard
                    key={site.id}
                    site={site}
                    days={data.days}
                    selected={site.id === selectedSiteId}
                    onEdit={() => editSite(site.id)}
                    onDeployments={() => openDeployments(site.id)}
                  />
                ))}
              </section>
            )}

            <Charts data={data} />
            <Flow data={data} onOpen={openDeployments} />

            <div className="grid items-start gap-4 lg:grid-cols-2">
              <Panel title={t('Content by type')} description={t('Everything saved in the CMS, published or not.')}>
                {data.byType.length > 0 ? (
                  <BarList
                    label={t('Content by type')}
                    items={data.byType.map(({ type, count }) => ({ key: type, label: contentTypeLabel(t, type), value: count }))}
                  />
                ) : (
                  <p className="grid min-h-40 flex-1 place-items-center text-sm text-muted-foreground">{t('There is no content yet.')}</p>
                )}
              </Panel>
              <Panel title={t('Latest changes')} description={t('Who changed what, on any site.')}>
                <ActivityFeed activity={data.activity} sites={data.sites} />
              </Panel>
            </div>

            {selectedSite && (
              <section ref={shortcuts} tabIndex={-1} aria-labelledby="dashboard-shortcuts" className="rounded-2xl outline-none">
                <h2 id="dashboard-shortcuts" className="mb-3 text-base font-bold text-card-foreground">
                  {t('Edit {{site}}', { site: selectedSite.name })}
                </h2>
                <nav aria-labelledby="dashboard-shortcuts" className="flex flex-wrap gap-2">
                  {SHORTCUTS.filter((item) => isPathEnabled(item.path)).map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-card-foreground transition-colors hover:border-primary hover:text-accent-ink"
                    >
                      {t(item.label)}
                    </Link>
                  ))}
                </nav>
              </section>
            )}
          </div>
        )}
      </div>
    </Layout>
  )
}

function Totals({ data }: { data: DashboardResponse }) {
  const { t } = useTranslation()
  const { totals, days } = data
  const finished = totals.buildsReady + totals.buildsFailed
  return (
    <section aria-label={t('Summary')} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard
        icon={<EditIcon />}
        label={t('Items changed')}
        value={formatNumber(totals.changes)}
        detail={comparison(t, data) ?? t('In the last {{days}} days', { days })}
      />
      <StatCard
        icon={<DeployIcon />}
        label={t('Builds')}
        value={formatNumber(totals.builds)}
        detail={finished > 0
          ? t('{{percent}}% finished well', { percent: Math.floor((totals.buildsReady / finished) * 100) })
          : t('In the last {{days}} days', { days })}
      />
      <StatCard
        icon={<PagesIcon />}
        label={t('Content items')}
        value={formatNumber(totals.items)}
        detail={totals.sites === 1 ? t('On 1 site') : t('On {{n}} sites', { n: totals.sites })}
      />
      <StatCard
        icon={<MultimediaIcon />}
        label={t('Space used')}
        value={formatBytes(totals.storageBytes)}
        detail={totals.files === 1 ? t('1 file') : t('{{n}} files', { n: formatNumber(totals.files) })}
      />
    </section>
  )
}

function Charts({ data }: { data: DashboardResponse }) {
  const { t } = useTranslation()
  const { totals, days, trackedSince } = data
  const trackedDay = trackedSince ? localDate(trackedSince) : undefined
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartPanel
        title={t('Items changed per day')}
        description={t('On all sites. Several saves of an item on one day count once.')}
        series={[{ key: 'changes', label: t('items changed'), color: 'var(--chart-main)' }]}
        days={data.byDay.map((day) => ({ date: day.date, values: [day.changes], estimated: !trackedDay || day.date < trackedDay }))}
        estimatedLabel={trackedDay
          ? t('Estimated: changes are only recorded since {{day}}', { day: formatDay(trackedDay) })
          : t('Estimated from the dates of the items')}
        empty={t('Nothing changed in the last {{days}} days.', { days })}
      />
      <ChartPanel
        title={t('Builds per day')}
        description={totals.averageBuildSeconds > 0
          ? t('A build takes {{time}} on average.', { time: formatSeconds(totals.averageBuildSeconds) })
          : t('Started from the CMS, on all sites.')}
        series={[
          { key: 'ready', label: t('Finished well'), color: 'var(--chart-good)' },
          { key: 'failed', label: t('Failed'), color: 'var(--chart-bad)' },
          { key: 'other', label: t('Running or canceled'), color: 'var(--chart-other)' },
        ]}
        days={data.byDay.map((day) => ({ date: day.date, values: [day.buildsReady, day.buildsFailed, day.buildsOther] }))}
        empty={t('No builds in the last {{days}} days.', { days })}
      />
    </div>
  )
}

function Flow({ data, onOpen }: { data: DashboardResponse; onOpen: (siteId: string) => void }) {
  const { t } = useTranslation()
  const hasEnvironments = (site: DashboardResponse['sites'][number]) => site.environments.some((env) => env.isActive)
  const shown = data.sites.filter(hasEnvironments)
  const missing = data.sites.filter((site) => !hasEnvironments(site))
  if (shown.length === 0) return null
  const legend = [
    { tone: 'border-success bg-success-soft', label: t('Last build finished well') },
    { tone: 'border-danger bg-danger-soft', label: t('Last build failed') },
    { tone: 'border-accent-ink bg-accent-soft', label: t('Building') },
    { tone: 'border-border bg-muted', label: t('Never built or canceled') },
  ]
  return (
    <Panel title={t('From the CMS to each environment')} description={t('Where the content of each site is now. Choose one to see its deployments.')}>
      <Suspense fallback={<Skeleton variant="rectangular" height={shown.length * 78} />}>
        <SitesFlow sites={shown} onOpen={onOpen} />
      </Suspense>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        {legend.map((item) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <span className={`h-3 w-4 rounded border ${item.tone}`} aria-hidden="true" />{item.label}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="w-5 border-t-2 border-dashed border-warning" aria-hidden="true" />{t('Changes that are not there yet')}
        </li>
      </ul>
      {missing.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {t('Without environments yet: {{sites}}', { sites: missing.map((site) => site.name).join(', ') })}
        </p>
      )}
    </Panel>
  )
}

function LoadingDashboard() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rectangular" height={118} />)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="grid place-items-center rounded-2xl border border-border bg-card py-16"><MoodPop mood="asleep" className="h-14 w-11" /></div>)}
      </div>
    </div>
  )
}

function greeting(t: TFunction, name?: string) {
  const hour = new Date().getHours()
  const first = name?.trim().split(/\s+/)[0] ?? ''
  if (hour >= 5 && hour < 12) return t('Good morning, {{name}}', { name: first })
  if (hour >= 12 && hour < 19) return t('Good afternoon, {{name}}', { name: first })
  return t('Good evening, {{name}}', { name: first })
}

/** The one sentence to read when there is no time for the rest. */
function summary(t: TFunction, data: DashboardResponse) {
  const worried = data.sites.filter((site) => siteMood(t, site).mood === 'worried')
  if (worried.length > 0) return t('These sites need help: {{sites}}.', { sites: worried.map((site) => site.name).join(', ') })
  const waiting = data.sites.filter((site) => siteMood(t, site).mood === 'waiting').length
  if (waiting === 1) return t('All good. 1 site has changes waiting.')
  if (waiting > 1) return t('All good. {{n}} sites have changes waiting.', { n: waiting })
  return t('All good on every site.')
}

/** Only compares two periods that were both recorded, never an estimate. */
function comparison(t: TFunction, { totals, days, from, trackedSince }: DashboardResponse) {
  const [year, month, day] = from.split('-').map(Number)
  if (!trackedSince || new Date(trackedSince) > new Date(year, month - 1, day - days)) return undefined
  const difference = totals.changes - totals.changesPrevious
  if (difference === 0) return t('Same as the {{days}} days before', { days })
  return difference > 0
    ? t('{{n}} more than the {{days}} days before', { n: formatNumber(difference), days })
    : t('{{n}} fewer than the {{days}} days before', { n: formatNumber(-difference), days })
}
