import { useTranslation } from 'react-i18next'
import type { DashboardActivity, DashboardSite } from '@/actions/dashboard'
import { contentTypeLabel } from '@/components/content-deploy/labels'
import { formatDateTime, timeAgo } from '@/components/deployments/format'
import { EditIcon, PlusIcon, TrashIcon } from '@/shared/components/atoms/icons'

const LOOK = {
  created: { icon: PlusIcon, tone: 'bg-success-soft text-success' },
  updated: { icon: EditIcon, tone: 'bg-accent-soft text-accent-ink' },
  deleted: { icon: TrashIcon, tone: 'bg-danger-soft text-danger' },
}

export function ActivityFeed({ activity, sites }: { activity: DashboardActivity[]; sites: DashboardSite[] }) {
  const { t } = useTranslation()
  const action = { created: t('Created'), updated: t('Edited'), deleted: t('Deleted') }
  if (activity.length === 0) {
    return <p className="grid min-h-40 flex-1 place-items-center text-center text-sm text-muted-foreground">{t('Nobody has changed anything yet.')}</p>
  }
  return (
    <ol className="flex flex-col gap-3.5">
      {activity.map((entry, i) => {
        const { icon: Icon, tone } = LOOK[entry.action]
        const isText = entry.itemType === 'site_text'
        return (
          <li key={i} className="flex items-start gap-3">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full [&_svg]:h-4 [&_svg]:w-4 ${tone}`} aria-hidden="true"><Icon /></span>
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium text-card-foreground">{isText ? t('Site texts') : entry.title || contentTypeLabel(t, entry.itemType)}</p>
              <p className="text-xs text-muted-foreground">
                {[
                  action[entry.action],
                  !isText && contentTypeLabel(t, entry.itemType),
                  entry.siteId ? sites.find((site) => site.id === entry.siteId)?.name : t('All sites'),
                  entry.userName,
                ].filter(Boolean).join(' · ')}
                {' · '}<time dateTime={entry.createdAt} title={formatDateTime(entry.createdAt)}>{timeAgo(entry.createdAt)}</time>
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
