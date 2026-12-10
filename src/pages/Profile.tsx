import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import Layout from '@/components/Layout'

export default function Profile() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(i18n.language)
    : ''

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-card rounded-lg shadow-lg border border-border overflow-hidden">
          <div className="h-32 bg-linear-to-r from-primary-500 to-accent-500"></div>
          <div className="px-6 pb-6">
            <div className="flex items-end -mt-16 mb-4">
              <div className="w-32 h-32 rounded-full border-4 border-card bg-linear-to-br from-primary-400 to-accent-400 flex items-center justify-center text-white text-4xl font-bold shadow-xl">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            </div>
            <h2 className="text-3xl font-bold text-card-foreground mb-2">{user?.name}</h2>
            <p className="text-muted-foreground">{user?.email}</p>
          </div>
        </div>

        <div className="bg-card rounded-lg shadow-lg border border-border p-6">
          <h3 className="text-xl font-bold text-card-foreground mb-6">{t('Profile Information')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="block text-sm font-medium text-card-foreground mb-2">{t('Full Name')}</p>
              <div className="px-4 py-3 bg-secondary rounded-lg text-foreground">{user?.name}</div>
            </div>
            <div>
              <p className="block text-sm font-medium text-card-foreground mb-2">{t('Email Address')}</p>
              <div className="px-4 py-3 bg-secondary rounded-lg text-foreground">{user?.email}</div>
            </div>
            {memberSince && (
              <div>
                <p className="block text-sm font-medium text-card-foreground mb-2">{t('Member Since')}</p>
                <div className="px-4 py-3 bg-secondary rounded-lg text-foreground">{memberSince}</div>
              </div>
            )}
          </div>
          <div className="mt-6">
            <Link
              to="/change-password"
              className="inline-flex bg-primary text-primary-foreground px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-colors font-medium"
            >
              {t('Change Password')}
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  )
}
