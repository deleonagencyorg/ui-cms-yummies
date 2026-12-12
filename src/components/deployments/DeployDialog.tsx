import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from '@/components/Modal'
import { useAuth } from '@/contexts/AuthContext'
import type { SiteEnvironmentResponse } from '@/actions/site-environments'
import { useDeployCheck } from '@/queries/site-environments'
import { useDeploy } from '@/mutations/site-environments'
import { deployGateMessage } from '@/constants/deployGate'
import { timeAgo } from './format'

interface Props {
  siteId: string
  environment: SiteEnvironmentResponse
  /** A build cannot change the content: each environment keeps its versions. */
  perEnvironment?: boolean
  onClose: () => void
}

// Reasons nobody can bypass: there is nothing to deploy, or a build is already running.
const BLOCKING_REASONS = new Set(['deploy_hook_not_configured', 'environment_inactive', 'deploy_in_progress'])
// Reasons a preview deploy fixes.
const NEEDS_PREVIEW_REASONS = new Set(['no_successful_preview', 'content_changed_since_preview'])

export default function DeployDialog({ siteId, environment, perEnvironment = false, onClose }: Props) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const isRoot = !!user?.isRoot

  const { data: check, isLoading } = useDeployCheck(siteId, environment.id)
  const deploy = useDeploy({ onSuccess: onClose })
  const deployPreview = useDeploy()

  const [reviewConfirmed, setReviewConfirmed] = useState(false)
  const [override, setOverride] = useState(false)
  const [overrideReason, setOverrideReason] = useState('')

  const needsReview = !!check?.requiresReview
  const blocked = !!check?.reason && BLOCKING_REASONS.has(check.reason)
  const gateOpen = !!check?.allowed
  const latest = check?.latestPreview
  const reviewedEnv =
    check?.previewEnvironments.find((p) => p.id === latest?.environmentId) ?? check?.previewEnvironments[0]
  const reviewUrl = reviewedEnv?.url || latest?.vercelUrl

  const canSubmit =
    !!check &&
    !blocked &&
    !deploy.isPending &&
    (!needsReview
      ? gateOpen
      : (gateOpen && reviewConfirmed) || (isRoot && override && overrideReason.trim().length > 0))

  const handleDeploy = () => {
    deploy.mutate({
      siteId,
      envId: environment.id,
      data: {
        reviewConfirmed: needsReview ? reviewConfirmed : undefined,
        override: override || undefined,
        overrideReason: override ? overrideReason.trim() : undefined,
      },
    })
  }

  return (
    <Modal title={t('Deploy {{env}}', { env: environment.name })} onClose={onClose} maxWidth="max-w-lg" scrollBody>
      <div className="p-6 space-y-5">
        <p className="text-sm text-card-foreground">
          {perEnvironment
            ? t('This starts a new Vercel build now, with the content chosen for this environment, and publishes it to')
            : t('This starts a new Vercel build that publishes the current CMS content to')}{' '}
          {environment.url ? (
            <a href={environment.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              {environment.url}
            </a>
          ) : (
            <strong>{environment.name}</strong>
          )}
          .
        </p>

        {isLoading || !check ? (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
            {t('Checking...')}
          </div>
        ) : blocked ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {deployGateMessage(t, check.reason)}
          </div>
        ) : needsReview ? (
          <>
            {gateOpen ? (
              <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                {t('{{preview}} was built with the current content {{when}}.', {
                  preview: latest?.environmentName ?? reviewedEnv?.name ?? t('A preview'),
                  when: timeAgo(latest?.finishedAt ?? latest?.createdAt),
                })}
                {reviewUrl && (
                  <a href={reviewUrl} target="_blank" rel="noopener noreferrer" className="ml-1 font-medium underline">
                    {t('Open it to review')}
                  </a>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-3">
                <p>{deployGateMessage(t, check.reason)}</p>
                {check.contentUpdatedAt && (
                  <p className="text-xs">{t('Last content change: {{when}}', { when: timeAgo(check.contentUpdatedAt) })}</p>
                )}
                {check.reason && NEEDS_PREVIEW_REASONS.has(check.reason) && check.previewEnvironments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {check.previewEnvironments.map((preview) => (
                      <button
                        key={preview.id}
                        type="button"
                        disabled={deployPreview.isPending}
                        onClick={() => deployPreview.mutate({ siteId, envId: preview.id, data: {} })}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 disabled:opacity-50"
                      >
                        {t('Deploy {{env}} first', { env: preview.name })}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <label className={`flex items-start gap-2 ${gateOpen ? 'cursor-pointer' : 'opacity-50'}`}>
              <input
                type="checkbox"
                checked={reviewConfirmed}
                disabled={!gateOpen}
                onChange={(e) => setReviewConfirmed(e.target.checked)}
                className="w-4 h-4 mt-0.5"
              />
              <span className="text-sm text-card-foreground">
                {t('I reviewed these changes on {{preview}} and they are ready for production.', {
                  preview: reviewedEnv?.name ?? t('the preview environment'),
                })}
              </span>
            </label>

            {isRoot && (
              <div className="rounded-lg border border-border p-4 space-y-3">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={override}
                    onChange={(e) => setOverride(e.target.checked)}
                    className="w-4 h-4 mt-0.5"
                  />
                  <span className="text-sm text-card-foreground">
                    {t('Override the review gate')}
                    <span className="block text-xs text-muted-foreground">
                      {t('Deploys production without a reviewed preview. The reason is saved in the history.')}
                    </span>
                  </span>
                </label>
                {override && (
                  <textarea
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    maxLength={1000}
                    rows={2}
                    placeholder={t('Reason (required)')}
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                )}
              </div>
            )}
          </>
        ) : null}

        <div className="flex gap-3 justify-end pt-2 border-t border-border">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-border rounded-lg hover:bg-secondary">
            {t('Cancel')}
          </button>
          <button
            type="button"
            onClick={handleDeploy}
            disabled={!canSubmit}
            className={`px-4 py-2 rounded-lg text-white disabled:opacity-50 ${
              environment.kind === 'production' ? 'bg-red-600 hover:bg-red-700' : 'bg-primary hover:bg-primary/90'
            }`}
          >
            {deploy.isPending ? t('Starting...') : t('Deploy {{env}}', { env: environment.name })}
          </button>
        </div>
      </div>
    </Modal>
  )
}
