import type { ReactNode } from 'react'
import BrandLogo from '@/components/BrandLogo'
import { useBranding } from '@/contexts/BrandingContext'
import { AuthLayout } from '@/shared/components/templates/auth_layout'

interface AuthPageProps {
  title: string
  description?: string
  /** Below the form. */
  footer?: ReactNode
  children: ReactNode
}

/** Sign-in and password pages, with the CMS's own logo and name. */
export default function AuthPage(props: AuthPageProps) {
  const { logo, name, tag } = useBranding()
  return <AuthLayout logo={<BrandLogo src={logo} />} name={name} tag={tag} {...props} />
}
