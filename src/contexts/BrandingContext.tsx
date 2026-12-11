/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { useBrandingQuery } from '@/queries/branding'
import type { BrandingResponse } from '@/actions/branding'

// index.html reads this key too, to set the tab before the first paint.
const CACHE_KEY = 'cms-ui-branding'
const DEFAULT_NAME = 'De León'
const DEFAULT_FAVICON = '/favicon.png'

interface Branding {
  name: string
  /** Null shows the default logo. */
  logo: string | null
  favicon: string
  /** Goes next to the name, unless the name already says it. */
  tag?: string
}

/** What to show for the saved branding. Empty fields get the defaults. */
export function resolveBranding(saved: Partial<BrandingResponse> | null | undefined): Branding {
  const name = saved?.name?.trim() || DEFAULT_NAME
  return {
    name,
    logo: saved?.logo || null,
    favicon: saved?.favicon || DEFAULT_FAVICON,
    tag: /\bcms\b/i.test(name) ? undefined : 'CMS',
  }
}

function readCache(): BrandingResponse | null {
  try {
    const cached: unknown = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null')
    return cached && typeof cached === 'object' ? (cached as BrandingResponse) : null
  } catch {
    return null
  }
}

const BrandingContext = createContext<Branding>(resolveBranding(null))

/** The CMS's own name and logo, also before anyone signs in. */
export function BrandingProvider({ children }: { children: ReactNode }) {
  const { data } = useBrandingQuery()
  const branding = resolveBranding(data ?? readCache())
  const title = branding.tag ? `${branding.name} ${branding.tag}` : branding.name

  useEffect(() => {
    if (!data) return
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ...data, title }))
    } catch {
      // Storage unavailable: the next visit starts with the defaults.
    }
  }, [data, title])

  useEffect(() => {
    document.title = title
  }, [title])

  useEffect(() => {
    document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.setAttribute('href', branding.favicon)
  }, [branding.favicon])

  return <BrandingContext.Provider value={branding}>{children}</BrandingContext.Provider>
}

export const useBranding = () => useContext(BrandingContext)
