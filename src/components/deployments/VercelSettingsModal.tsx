import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from '@/components/Modal'
import type { VercelSettingsResponse } from '@/actions/vercel-settings'
import { useDisconnectVercel, useUpdateVercelSettings } from '@/mutations/vercel-settings'

interface Props {
  settings: VercelSettingsResponse
  onClose: () => void
}

const inputClass =
  'w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50'
const labelClass = 'block text-sm font-medium text-card-foreground mb-2'
const hintClass = 'mt-1 text-xs text-muted-foreground'

export default function VercelSettingsModal({ settings, onClose }: Props) {
  const { t } = useTranslation()
  const [token, setToken] = useState('')
  const [teamId, setTeamId] = useState(settings.teamId)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const updateMutation = useUpdateVercelSettings({ onSuccess: onClose })
  const disconnectMutation = useDisconnectVercel({ onSuccess: onClose })
  const isPending = updateMutation.isPending || disconnectMutation.isPending

  const savedInCms = settings.source === 'cms'
  const canKeepToken = savedInCms && !settings.tokenUnreadable

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateMutation.mutate({ token: token.trim() || undefined, teamId: teamId.trim() })
  }

  return (
    <Modal title={t('Vercel connection')} onClose={onClose} maxWidth="max-w-lg" scrollBody>
      <form onSubmit={handleSubmit} className="p-6 space-y-5" autoComplete="off">
        <p className="text-sm text-muted-foreground">
          {t('Used by every site to follow the status of its builds. The token is checked with Vercel, stored encrypted on the server and never shown again.')}
        </p>

        {!settings.canStoreSecrets && (
          <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {t('The server has no SECRETS_ENCRYPTION_KEY, so it cannot store secrets yet.')}
          </p>
        )}
        {settings.tokenUnreadable && (
          <p className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {t('The saved token can no longer be read. Enter it again.')}
          </p>
        )}
        {settings.source === 'server' && (
          <p className="rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-card-foreground">
            {t('Connected with the token configured on the server. Saving one here replaces it.')}
          </p>
        )}

        <div>
          <label htmlFor="vercel-token" className={labelClass}>{t('Access token')}</label>
          <input
            id="vercel-token"
            type="password"
            autoComplete="new-password"
            spellCheck={false}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required={!canKeepToken}
            disabled={!settings.canStoreSecrets}
            maxLength={500}
            placeholder={
              canKeepToken
                ? t('Configured (…{{hint}}). Leave empty to keep it.', { hint: settings.tokenHint ?? '' })
                : undefined
            }
            className={inputClass}
          />
          <p className={hintClass}>{t('Vercel → Account Settings → Tokens. Limit it to the team that owns the projects.')}</p>
        </div>

        <div>
          <label htmlFor="vercel-team" className={labelClass}>{t('Team ID')}</label>
          <input
            id="vercel-team"
            type="text"
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            disabled={!settings.canStoreSecrets}
            maxLength={100}
            placeholder="team_…"
            className={inputClass}
          />
          <p className={hintClass}>{t('Vercel → Team Settings → General. Leave empty for a personal account.')}</p>
        </div>

        {savedInCms && (
          <div className="border-t border-border pt-4">
            {confirmRemove ? (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <p className="text-sm text-card-foreground">{t('Build status will stop updating. Remove the token?')}</p>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => disconnectMutation.mutate()}
                  className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {t('Remove token')}
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmRemove(true)} className="text-sm text-red-600 hover:underline">
                {t('Remove the saved token')}
              </button>
            )}
          </div>
        )}

        <div className="flex gap-3 justify-end pt-4 border-t border-border">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-border rounded-lg hover:bg-secondary">
            {t('Cancel')}
          </button>
          <button
            type="submit"
            disabled={isPending || !settings.canStoreSecrets}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
          >
            {updateMutation.isPending ? t('Checking with Vercel...') : t('Save')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
