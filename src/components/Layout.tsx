import type { ReactNode } from 'react'

/**
 * The frame now comes from AppShell, around every route. This stays only until
 * the pages that still import it are migrated.
 */
export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
