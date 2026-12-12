import type { TFunction } from 'i18next'
import type { DashboardEnvironment, DashboardSite } from '@/actions/dashboard'
import { ACTIVE_DEPLOYMENT_STATES } from '@/actions/site-environments'

/** How a site is doing, worst news first. */
export type Mood = 'happy' | 'waiting' | 'building' | 'worried' | 'asleep'

export const isBuilding = (env: DashboardEnvironment) =>
  !!env.lastBuildState && ACTIVE_DEPLOYMENT_STATES.includes(env.lastBuildState)

export function siteMood(t: TFunction, site: DashboardSite): { mood: Mood; text: string } {
  if (site.status === 'maintenance') return { mood: 'asleep', text: t('In maintenance') }
  if (site.status !== 'active') return { mood: 'asleep', text: t('Inactive') }

  const environments = site.environments.filter((env) => env.isActive)
  if (environments.length === 0) return { mood: 'asleep', text: t('No environments yet') }

  const failed = environments.filter((env) => env.lastBuildState === 'error')
  if (failed.length > 0) {
    return { mood: 'worried', text: t('The last build of {{env}} failed', { env: failed.map((env) => env.name).join(', ') }) }
  }
  const building = environments.filter(isBuilding)
  if (building.length > 0) {
    return { mood: 'building', text: t('Building {{env}}', { env: building.map((env) => env.name).join(', ') }) }
  }
  const pending = Math.max(0, ...environments.map((env) => env.pending ?? 0))
  if (pending > 0) {
    return { mood: 'waiting', text: pending === 1 ? t('1 change not sent') : t('{{n}} changes not sent', { n: pending }) }
  }
  if (environments.every((env) => !env.lastBuildState)) return { mood: 'asleep', text: t('Never built from the CMS') }
  if (environments.some((env) => env.outdated)) return { mood: 'waiting', text: t('Changes waiting for a build') }
  return { mood: 'happy', text: t('Everything is up to date') }
}
