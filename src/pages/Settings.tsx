import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import Layout from '@/components/Layout'
import { useTheme } from '@/contexts/ThemeContext'

export default function Settings() {
  const { t } = useTranslation()
  const { theme, setTheme } = useTheme()
  const options = [
    { id: 'light' as const, label: t('Light') },
    { id: 'dark' as const, label: t('Dark') },
  ]

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-card rounded-lg shadow-lg border border-border p-6 space-y-6">
          <h2 className="text-2xl font-bold text-card-foreground">{t('Settings')}</h2>

          <div>
            <h3 className="text-lg font-semibold text-card-foreground mb-4">{t('Appearance')}</h3>
            <div className="flex items-center justify-between gap-4 p-4 bg-secondary rounded-lg">
              <div>
                <p className="font-medium text-card-foreground">{t('Theme')}</p>
                <p className="text-sm text-muted-foreground">{t('Choose your preferred theme')}</p>
              </div>
              <div className="flex gap-2">
                {options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setTheme(option.id)}
                    className={`px-3 py-1.5 text-sm rounded-md ${
                      theme === option.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-background text-foreground hover:bg-background/80'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-card-foreground mb-4">{t('Security')}</h3>
            <div className="flex items-center justify-between gap-4 p-4 bg-secondary rounded-lg">
              <div>
                <p className="font-medium text-card-foreground">{t('Change Password')}</p>
                <p className="text-sm text-muted-foreground">{t('Update your password regularly')}</p>
              </div>
              <Link to="/change-password" className="text-primary hover:underline font-medium">
                {t('Change')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
