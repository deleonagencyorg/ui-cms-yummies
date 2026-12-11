import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'
import type { ForgotPasswordRequest, SuccessResponse } from '@/types/auth.types'
import AuthPage from '@/components/AuthPage'
import { Button } from '@/shared/components/atoms/button'
import { Input } from '@/shared/components/atoms/input'

export default function ForgotPassword() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await axiosInstance.post<SuccessResponse>(
        API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
        { email } as ForgotPasswordRequest
      )

      toast.success(response.data.message || t("Password reset link has been sent to your email."))
      setEmail('')
    } catch (err: unknown) {
      const errorMessage = (err as { response?: { data?: { error?: string } } }).response?.data?.error || 'Failed to send reset link. Please try again.'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthPage
      title={t("Forgot Password")}
      description={t("Enter your email address and we'll send you a link to reset your password.")}
      footer={<Link to="/login">{t("Back to Login")}</Link>}
    >
      <form onSubmit={handleSubmit}>
        <Input
          label={t("Email Address")}
          inputType="email"
          size="lg"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={isLoading}
          placeholder="your@email.com"
        />
        <Button type="submit" size="lg" loading={isLoading}>
          {isLoading ? t("Sending...") : t("Send Reset Link")}
        </Button>
      </form>
    </AuthPage>
  )
}
