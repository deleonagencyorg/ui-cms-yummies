import { useTranslation } from 'react-i18next'
import { useSite } from '@/contexts/SiteContext'
import { useContentPerEnvironment, useContentStatus } from '@/queries/content'
import { useSiteEnvironments } from '@/queries/site-environments'

/** For delete dialogs: deleting an item takes it off every environment. */
export function DeleteEverywhereNotice({ type, itemKey }: { type: string; itemKey?: string }) {
  const { selectedSiteId } = useSite()
  const enabled = useContentPerEnvironment(selectedSiteId)
  return selectedSiteId && enabled && itemKey ? <Notice siteId={selectedSiteId} type={type} itemKey={itemKey} /> : null
}

function Notice({ siteId, type, itemKey }: { siteId: string; type: string; itemKey: string }) {
  const { t } = useTranslation()
  const { data: environments = [] } = useSiteEnvironments(siteId)
  const { data: status, isSuccess } = useContentStatus(siteId, type, itemKey)
  const shown = environments.filter((env) => status?.[0]?.environments[env.id])
  if (!isSuccess) return null

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900">
      {shown.length > 0
        ? t('It will be removed from {{envs}}, and those sites will be built again.', {
            envs: shown.map((env) => env.name).join(', '),
          })
        : t('No environment shows it.')}
      {type === 'brand' && <p className="mt-1">{t('Brands are shared: it is removed from the other sites too.')}</p>}
    </div>
  )
}
