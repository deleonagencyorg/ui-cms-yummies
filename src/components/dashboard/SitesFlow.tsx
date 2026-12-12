import { useMemo, type KeyboardEvent, type SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { DashboardSite } from '@/actions/dashboard'
import { renderArchitecture } from '@/vendor/archify/architecture.mjs'
import { sitesFlow } from './flowDiagram'

/** Diagram of every site and its environments, drawn with Archify. */
export default function SitesFlow({ sites, onOpen }: { sites: DashboardSite[]; onOpen: (siteId: string) => void }) {
  const { t } = useTranslation()
  // Archify escapes every text, so names cannot add markup.
  const svg = useMemo(() => ({ __html: renderArchitecture(sitesFlow(t, sites)) }), [sites, t])

  const open = (event: SyntheticEvent) => {
    const node = (event.target as Element).closest<SVGElement>('[data-node-id]')?.dataset.nodeId
    const site = sites.find((s) => node === `site-${s.id}` || s.environments.some((env) => node === `env-${env.id}`))
    if (!site) return
    event.preventDefault()
    onOpen(site.id)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') open(event)
  }

  return <div className="sites-flow overflow-x-auto rounded-xl border border-border" onClick={open} onKeyDown={onKeyDown} dangerouslySetInnerHTML={svg} />
}
