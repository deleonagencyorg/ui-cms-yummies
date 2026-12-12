import type { TFunction } from 'i18next'
import type { DashboardEnvironment, DashboardSite } from '@/actions/dashboard'
import { timeAgo } from '@/components/deployments/format'
import { deploymentStateLabel } from '@/constants/deployGate'
import type { ArchitectureComponent, ArchitectureConnection, ArchitectureDiagram } from '@/vendor/archify/architecture.mjs'
import { isBuilding } from './siteMood'

const WIDTH = 860
const NODE: [number, number] = [190, 46]
const COLUMN = { site: 16, preview: 335, production: 654 }
const ROW = 66
const TOP = 26
const LABEL_LIMIT = 24

const clip = (text: string) => (text.length > LABEL_LIMIT ? `${text.slice(0, LABEL_LIMIT - 1).trimEnd()}…` : text)

/**
 * Where the content of each site goes: site, previews, production. Production follows
 * the previews when it requires a review; otherwise it gets the content directly.
 */
export function sitesFlow(t: TFunction, sites: DashboardSite[]): ArchitectureDiagram {
  const components: ArchitectureComponent[] = []
  const connections: ArchitectureConnection[] = []
  let row = 0

  for (const site of sites) {
    const environments = site.environments.filter((env) => env.isActive)
    if (environments.length === 0) continue
    const previews = environments.filter((env) => env.kind === 'preview')
    const productions = environments.filter((env) => env.kind === 'production')
    const rows = Math.max(previews.length, productions.length, 1)
    const y = (index: number, count: number) => TOP + (row + index + (rows - count) / 2) * ROW

    const siteNode = `site-${site.id}`
    components.push({
      id: siteNode,
      type: 'frontend',
      label: clip(site.name),
      sublabel: site.items === 1 ? t('1 item') : t('{{n}} items', { n: site.items }),
      ariaLabel: t('Deployments of {{site}}', { site: site.name }),
      pos: [COLUMN.site, y(0, 1)],
      size: NODE,
    })
    const add = (env: DashboardEnvironment, x: number, top: number) => {
      const state = env.lastBuildState
        ? `${deploymentStateLabel(t, env.lastBuildState)} · ${timeAgo(env.lastBuildAt)}`
        : t('Never built from the CMS')
      components.push({
        id: `env-${env.id}`,
        ...look(env),
        label: clip(env.name),
        sublabel: state,
        ariaLabel: `${site.name}, ${env.name}: ${state}`,
        pos: [x, top],
        size: NODE,
      })
    }
    // Above the end of the arrow, clear of its corners and of the arrows beside it.
    const labelAt = (x: number, top: number, arrows = 1): [number, number] => [x - 38, top + NODE[1] / 2 - 7 * arrows]
    previews.forEach((env, i) => {
      const top = y(i, previews.length)
      add(env, COLUMN.preview, top)
      connections.push({ from: siteNode, to: `env-${env.id}`, ...waiting(t, env), labelAt: labelAt(COLUMN.preview, top) })
    })
    productions.forEach((env, i) => {
      const top = y(i, productions.length)
      add(env, COLUMN.production, top)
      const to = `env-${env.id}`
      if (env.requiresReview && previews.length > 0) {
        previews.forEach((preview, p) => connections.push({
          from: `env-${preview.id}`, to, ...waiting(t, env), labelAt: labelAt(COLUMN.production, top, previews.length), ...(p > 0 ? { label: undefined } : {}),
        }))
      } else if (previews.length === 0) {
        connections.push({ from: siteNode, to, ...waiting(t, env), labelAt: labelAt(COLUMN.production, top) })
      } else {
        // Over the previews, in the free space above the site's first row.
        const lane = TOP + row * ROW - 11
        connections.push({
          from: siteNode, to, ...waiting(t, env), fromSide: 'top', toSide: 'top',
          via: [[COLUMN.site + NODE[0] / 2, lane], [COLUMN.production + NODE[0] / 2, lane]],
        })
      }
    })
    row += rows
  }

  return {
    meta: { title: t('From the CMS to each environment'), viewBox: [WIDTH, TOP + row * ROW] },
    components,
    connections,
  }
}

function look(env: DashboardEnvironment): Pick<ArchitectureComponent, 'type' | 'sigil'> {
  if (env.lastBuildState === 'ready') return { type: 'backend', sigil: 'success' }
  if (env.lastBuildState === 'error') return { type: 'security', sigil: 'failure' }
  if (isBuilding(env)) return { type: 'cloud', sigil: 'waiting' }
  return { type: 'external', sigil: 'neutral' }
}

function waiting(t: TFunction, env: DashboardEnvironment): Pick<ArchitectureConnection, 'label' | 'variant'> {
  if (env.pending) {
    return { variant: 'dashed', label: env.pending === 1 ? t('1 change') : t('{{n}} changes', { n: env.pending }) }
  }
  return env.outdated ? { variant: 'dashed', label: t('Not built yet') } : {}
}
