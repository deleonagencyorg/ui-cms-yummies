import { Fragment, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import Layout from '@/components/Layout'
import { useSite } from '@/contexts/SiteContext'
import { useSiteModules } from '@/lib/siteModules'
import type { SiteModuleKey } from '@/constants/siteModules'

interface RequireSiteProps {
  children: ReactNode
  modules?: SiteModuleKey[]
}

export default function RequireSite({ children }: RequireSiteProps) {
  const { selectedSiteId } = useSite()
  const { selectedSite, isLoading } = useSiteModules()
  const { t } = useTranslation()

  if (selectedSiteId && (isLoading || !selectedSite)) {
    return (
      <Layout>
        <p className="text-muted-foreground">{t("Loading...")}</p>
      </Layout>
    )
  }

  if (!selectedSiteId) {
    return (
      <Layout>
        <div className="rounded-lg border border-border bg-card p-6 text-card-foreground">
          <h2 className="text-xl font-semibold">{t('nav.selectSite')}</h2>
          <p className="mt-2 text-muted-foreground">{t('nav.selectSiteFirst')}</p>
        </div>
      </Layout>
    )
  }

  return <Fragment key={selectedSiteId}>{children}</Fragment>
}
