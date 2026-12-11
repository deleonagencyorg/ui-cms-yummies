import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useChangePassword } from '@/mutations/auth'
import AuthPage from '@/components/AuthPage'
import { Button } from '@/shared/components/atoms/button'
import { PasswordInput } from '@/shared/components/molecules/password_input'
import { useAuth } from '@/contexts/AuthContext'

export default function ChangePassword() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { logout, refreshUser } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const changePasswordMutation = useChangePassword()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validate passwords
    if (newPassword.length < 6) {
      setError(t('changePassword.errors.passwordTooShort'))
      return
    }

    if (newPassword !== confirmPassword) {
      setError(t('changePassword.errors.passwordsDoNotMatch'))
      return
    }

    if (currentPassword === newPassword) {
      setError(t('changePassword.errors.samePassword'))
      return
    }

    try {
      await changePasswordMutation.mutateAsync({
        oldPassword: currentPassword,
        newPassword,
      })

      // Refresh user data to clear mustChangePassword flag
      await refreshUser()

      // Show success toast
      toast.success(t('changePassword.success'))

      // Redirect to dashboard
      navigate('/dashboard')
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string; message?: string } } }
      const errorMessage = axiosErr.response?.data?.error || axiosErr.response?.data?.message || t('changePassword.errors.failed')
      setError(errorMessage)
      toast.error(errorMessage)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <AuthPage title={t('changePassword.title')} description={t('changePassword.description')}>
      <form onSubmit={handleSubmit}>
        <PasswordInput
          label={t('changePassword.fields.currentPassword')}
          size="lg"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
          placeholder="••••••••"
        />
        <PasswordInput
          label={t('changePassword.fields.newPassword')}
          hint={t('changePassword.hints.newPassword')}
          size="lg"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={6}
          placeholder="••••••••"
        />
        <PasswordInput
          label={t('changePassword.fields.confirmPassword')}
          size="lg"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={6}
          placeholder="••••••••"
        />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" size="lg" loading={changePasswordMutation.isPending}>
          {changePasswordMutation.isPending ? t('changePassword.buttons.changing') : t('changePassword.buttons.change')}
        </Button>
        <Button variant="secondary" size="lg" onClick={handleLogout}>{t('changePassword.buttons.logout')}</Button>
      </form>
    </AuthPage>
  )
}
