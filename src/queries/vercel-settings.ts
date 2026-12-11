import { useQuery } from '@tanstack/react-query'
import { vercelSettingsActions } from '@/actions/vercel-settings'

export const VERCEL_SETTINGS_KEY = ['vercel-settings'] as const

/** Root users only: the API answers 403 to everyone else. */
export const useVercelSettings = (enabled: boolean) =>
  useQuery({
    queryKey: VERCEL_SETTINGS_KEY,
    queryFn: vercelSettingsActions.get,
    enabled,
  })
