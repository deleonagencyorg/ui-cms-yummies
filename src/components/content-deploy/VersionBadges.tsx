import { useTranslation } from 'react-i18next'
import type { ContentStatus } from '@/actions/content'
import type { SiteEnvironmentResponse } from '@/actions/site-environments'
import { Badge } from '@/shared/components/atoms/badge'

/** "Draft v4 · QA v4 · Production v3". Yellow = the environment shows another version. */
export function VersionBadges({ status, environments }: {
  status: Pick<ContentStatus, 'latest' | 'environments'>
  environments: SiteEnvironmentResponse[]
}) {
  const { t } = useTranslation()
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge size="sm" dot={false}>{t('Draft')} v{status.latest}</Badge>
      {environments.map((env) => {
        const version = status.environments[env.id]
        return (
          <Badge key={env.id} size="sm" variant={!version ? 'default' : version === status.latest ? 'success' : 'warning'}>
            {env.name} {version ? `v${version}` : '—'}
          </Badge>
        )
      })}
    </span>
  )
}
