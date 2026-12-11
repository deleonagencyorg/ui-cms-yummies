import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { PERMISSIONS } from '@/constants/permissions'
import { usePermission } from '@/queries/permissions'
import Layout from '@/components/Layout'

export default function Home() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { allowed: canManageBranding } = usePermission(PERMISSIONS.MANAGE_BRANDING)

  const cards = [
    { to: '/dashboard', title: t('Dashboard'), text: t('Open the sections for the selected site') },
    { to: '/profile', title: t('Profile'), text: t('Your account, language and theme') },
    ...(canManageBranding ? [{ to: '/settings', title: t('Settings'), text: t('Change the CMS name and logo') }] : []),
  ]

  return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
        <div className="max-w-4xl mx-auto text-center px-4">
          <div className="bg-gradient-to-br from-primary-500 via-accent-500 to-primary-700 dark:from-primary-600 dark:via-accent-600 dark:to-primary-800 rounded-2xl p-12 shadow-2xl">
            <h1 className="text-5xl sm:text-6xl font-bold text-white mb-4 drop-shadow-lg">
              {t('Welcome back,')} {user?.name}!
            </h1>
            <p className="text-xl text-white/90 mb-8">
              {t('You are successfully logged in')}
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link
                to="/dashboard"
                className="bg-white dark:bg-card text-primary dark:text-card-foreground px-6 py-3 rounded-lg font-semibold hover:bg-white/90 dark:hover:bg-card/80 transition-all shadow-lg hover:shadow-xl"
              >
                {t('View Dashboard')}
              </Link>
              <Link
                to="/profile"
                className="bg-white/20 backdrop-blur-sm text-white border-2 border-white/50 px-6 py-3 rounded-lg font-semibold hover:bg-white/30 transition-all shadow-lg hover:shadow-xl"
              >
                {t('My Profile')}
              </Link>
            </div>
          </div>

          <div className={`grid grid-cols-1 ${canManageBranding ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6 mt-12`}>
            {cards.map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className="bg-card rounded-xl p-6 shadow-lg border border-border hover:border-primary transition-colors"
              >
                <h3 className="text-lg font-semibold text-card-foreground mb-2">{card.title}</h3>
                <p className="text-muted-foreground text-sm">{card.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}
