import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/contexts/AuthContext'
import AuthPage from '@/components/AuthPage'
import { Button } from '@/shared/components/atoms/button'
import { Input } from '@/shared/components/atoms/input'
import { PasswordInput } from '@/shared/components/molecules/password_input'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      await login(email, password)
      setTimeout(() => {
        navigate('/')
      }, 500)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('auth.login.failed'))
      setIsLoading(false)
    }
  }

  return (
    <AuthPage
      title={t('auth.login.title')}
      footer={<Link to="/forgot-password">{t('auth.login.forgotPassword')}</Link>}
    >
      <form onSubmit={handleSubmit}>
        <Input
          label={t('auth.login.email')}
          inputType="email"
          size="lg"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={isLoading}
          placeholder={t('auth.login.emailPlaceholder')}
        />
        <PasswordInput
          label={t('auth.login.password')}
          size="lg"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          disabled={isLoading}
          placeholder={t('auth.login.passwordPlaceholder')}
        />
        <Button type="submit" size="lg" loading={isLoading}>
          {isLoading ? t('auth.login.signingIn') : t('auth.login.signIn')}
        </Button>
      </form>
    </AuthPage>
  )
}
