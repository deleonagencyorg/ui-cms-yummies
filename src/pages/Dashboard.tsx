import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import Layout from '@/components/Layout'
import { useSite } from '@/contexts/SiteContext'
import { useSiteModules } from '@/lib/siteModules'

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
  const { selectedSiteId } = useSite()
  const { selectedSite, isPathEnabled } = useSiteModules()
  const links = SHORTCUTS.filter((item) => selectedSiteId && isPathEnabled(item.path))

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-card-foreground">{t('Dashboard')}</h2>
          <p className="text-muted-foreground mt-1">
            {selectedSite
              ? t('Open the sections for the selected site')
              : t('Choose a site in the sidebar. Its pages and catalog show up here.')}
          </p>
        </div>
        {selectedSite ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {links.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="bg-card rounded-lg border border-border p-4 hover:border-primary transition-colors"
              >
                <span className="font-medium text-card-foreground">{t(item.label)}</span>
              </Link>
            ))}
          </div>
        ) : (
          <Link
            to="/sites"
            className="inline-flex px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
          >
            {t('nav.sites')}
          </Link>
        )}
      </div>
    </Layout>
  )
}
