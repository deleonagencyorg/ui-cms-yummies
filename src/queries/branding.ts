import { useQuery } from '@tanstack/react-query'
import { brandingActions } from '@/actions/branding'

export const BRANDING_KEY = ['branding'] as const

export const useBrandingQuery = () =>
  useQuery({
    queryKey: BRANDING_KEY,
    queryFn: brandingActions.get,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
