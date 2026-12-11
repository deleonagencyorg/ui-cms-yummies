import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'
import type { ResetPasswordRequest, SuccessResponse } from '@/types/auth.types'
import AuthPage from '@/components/AuthPage'
import { Button } from '@/shared/components/atoms/button'
import { PasswordInput } from '@/shared/components/molecules/password_input'

export default function ResetPassword() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!token) {
      toast.error(t("Invalid or missing reset token."))
      return
    }

    if (password !== confirmPassword) {
      toast.error(t("Passwords do not match."))
      return
    }

    if (password.length < 6) {
      toast.error(t("Password must be at least 6 characters long."))
      return
    }

    setIsLoading(true)

    try {
      const response = await axiosInstance.post<SuccessResponse>(
        API_ENDPOINTS.AUTH.RESET_PASSWORD,
        { token, password } as ResetPasswordRequest
      )

      toast.success(response.data.message || t("Password reset successful! Redirecting to login..."))
      setPassword('')
      setConfirmPassword('')

      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate('/login')
      }, 2000)
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { error?: string } } }).response?.data?.error || 'Failed to reset password. Please try again.'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  if (!token) {
    return (
      <AuthPage
        title={t("Invalid Reset Link")}
        description={t("The password reset link is invalid or has expired.")}
        footer={<Link to="/login">{t("Back to Login")}</Link>}
      >
        <Button size="lg" onClick={() => navigate('/forgot-password')}>{t("Request New Link")}</Button>
      </AuthPage>
    )
  }

  return (
    <AuthPage
      title={t("Reset Password")}
      description={t("Enter your new password below.")}
      footer={<Link to="/login">{t("Back to Login")}</Link>}
    >
      <form onSubmit={handleSubmit}>
        <PasswordInput
          label={t("New Password")}
          size="lg"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          disabled={isLoading}
          placeholder={t("Enter new password")}
        />
        <PasswordInput
          label={t("Confirm Password")}
          size="lg"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={6}
          disabled={isLoading}
          placeholder={t("Confirm new password")}
        />
        <Button type="submit" size="lg" loading={isLoading}>
          {isLoading ? t("Resetting...") : t("Reset Password")}
        </Button>
      </form>
    </AuthPage>
  )
}
