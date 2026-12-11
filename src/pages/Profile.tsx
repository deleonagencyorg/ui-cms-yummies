import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useDisplayPreferences, type Language, type Theme } from '@/app/use_display_preferences'
import { Avatar } from '@/shared/components/atoms/avatar'
import { Button } from '@/shared/components/atoms/button'
import { Card } from '@/shared/components/atoms/card'
import { FormField } from '@/shared/components/molecules/form_field'
import { PageHeader } from '@/shared/components/molecules/page_header'
import { Segmented } from '@/shared/components/molecules/segmented'

export default function Profile() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, setTheme, language, setLanguage } = useDisplayPreferences()

  const details = [
    { label: t('Full Name'), value: user?.name },
    { label: t('Email Address'), value: user?.email },
    {
      label: t('Member Since'),
      value: user?.createdAt && new Date(user.createdAt).toLocaleDateString(i18n.language, { dateStyle: 'long' }),
    },
  ].filter((detail) => detail.value)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader title={t('Profile')} description={t('Your account and how the CMS looks for you')} />

      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={user?.name ?? ''} size="lg" />
          <dl className="grid flex-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {details.map(({ label, value }) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
                <dd className="break-words text-sm font-medium text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Card>

      <Card title={t('Preferences')} description={t('Saved to your account, so they follow you to any device.')}>
        <div className="flex flex-col gap-5">
          <FormField label={t('Language')}>
            <Segmented<Language>
              label={t('Language')}
              value={language}
              onChange={setLanguage}
              // Each language is named in itself, so anyone can find theirs.
              options={[
                { value: 'es', label: <span lang="es">Español</span> },
                { value: 'en', label: <span lang="en">English</span> },
              ]}
            />
          </FormField>
          <FormField label={t('Theme')}>
            <Segmented<Theme>
              label={t('Theme')}
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'light', label: t('Light') },
                { value: 'dark', label: t('Dark') },
              ]}
            />
          </FormField>
        </div>
      </Card>

      <Card
        title={t('Security')}
        description={t('Update your password regularly')}
        actions={<Button variant="secondary" onClick={() => navigate('/change-password')}>{t('Change Password')}</Button>}
      />
    </div>
  )
}
