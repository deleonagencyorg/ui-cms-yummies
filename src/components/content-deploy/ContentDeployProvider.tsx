/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { contentActions, type ContentIssue } from '@/actions/content'
import { useAuth } from '@/contexts/AuthContext'
import { setSavedVersionsHandler, type SavedBatch } from '@/lib/savedVersions'
import { CONTENT_KEYS } from '@/queries/content'
import { SITE_ENVIRONMENT_KEYS } from '@/queries/site-environments'
import { Button } from '@/shared/components/atoms/button'
import { Modal } from '@/shared/components/organisms/modal'
import { apiError, contentTypeLabel, reviewReasonLabel } from './labels'

interface Options {
  related?: 'include' | 'skip'
  overrideReason?: string
}

interface Problem {
  code: 'related_missing' | 'review_required'
  batch: SavedBatch
  options: Options
  issues: ContentIssue[]
}

interface ContentDeployContextType {
  /** Sends versions to environments. Asks the user when the API needs an answer. */
  deploy: (batch: SavedBatch, options?: Options) => Promise<void>
  isDeploying: boolean
}

const ContentDeployContext = createContext<ContentDeployContextType | undefined>(undefined)

export function useContentDeploy() {
  const context = useContext(ContentDeployContext)
  if (!context) throw new Error('useContentDeploy must be used within a ContentDeployProvider')
  return context
}

export function ContentDeployProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [pending, setPending] = useState(0)
  const [problem, setProblem] = useState<Problem | null>(null)

  const deploy = useCallback(
    async (batch: SavedBatch, options: Options = {}) => {
      const names = batch.environments.map((env) => env.name).join(', ')
      setPending((count) => count + 1)
      try {
        await contentActions.deploy(batch.siteId, {
          items: batch.items,
          environmentIds: batch.environments.map((env) => env.id),
          related: options.related,
          override: options.overrideReason ? true : undefined,
          overrideReason: options.overrideReason,
        })
        setProblem(null)
        toast.success(t('Sent to {{envs}}', { envs: names }), {
          description: t('It will be published with the next build, in 10 minutes at most. See Deployments.'),
        })
      } catch (error) {
        const data = apiError(error)
        if (data?.code === 'related_missing' || data?.code === 'review_required') {
          setProblem({ code: data.code, batch, options, issues: (data.details as ContentIssue[]) ?? [] })
        } else {
          setProblem(null)
          toast.error(t('It was saved as a draft, but not sent to {{envs}}', { envs: names }), {
            description: data?.error,
            duration: 20_000,
            action: { label: t('Retry'), onClick: () => void deploy(batch, options) },
          })
        }
      } finally {
        setPending((count) => count - 1)
        void queryClient.invalidateQueries({ queryKey: CONTENT_KEYS.all })
        void queryClient.invalidateQueries({ queryKey: SITE_ENVIRONMENT_KEYS.all })
      }
    },
    [queryClient, t],
  )

  useEffect(
    () =>
      setSavedVersionsHandler({
        onBatch: (batch) => void deploy(batch),
        onSaved: (recorded) => {
          void queryClient.invalidateQueries({ queryKey: CONTENT_KEYS.all })
          if (!recorded) toast.error(t('The draft was saved, but its version could not be recorded. Save it again.'))
        },
      }),
    [deploy, queryClient, t],
  )

  const value = useMemo(() => ({ deploy, isDeploying: pending > 0 }), [deploy, pending])

  return (
    <ContentDeployContext.Provider value={value}>
      {children}
      {problem && (
        <ProblemDialog
          problem={problem}
          loading={pending > 0}
          onClose={() => {
            setProblem(null)
            toast.info(t('Not sent. Your changes stay saved as a draft.'))
          }}
          onRetry={(options) => void deploy(problem.batch, { ...problem.options, ...options })}
        />
      )}
    </ContentDeployContext.Provider>
  )
}

function ProblemDialog({ problem, loading, onClose, onRetry }: {
  problem: Problem
  loading: boolean
  onClose: () => void
  onRetry: (options: Options) => void
}) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [reason, setReason] = useState('')
  const isReview = problem.code === 'review_required'
  const canOverride = isReview && !!user?.isRoot

  return (
    <Modal
      title={isReview ? t('This needs a review first') : t('Some related content is missing')}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>{t('Keep as draft')}</Button>
          {isReview ? (
            canOverride && (
              <Button variant="danger" loading={loading} disabled={!reason.trim()} onClick={() => onRetry({ overrideReason: reason.trim() })}>
                {t('Send without review')}
              </Button>
            )
          ) : (
            <>
              <Button variant="outlined" loading={loading} onClick={() => onRetry({ related: 'skip' })}>
                {t('Continue without it')}
              </Button>
              <Button loading={loading} onClick={() => onRetry({ related: 'include' })}>{t('Send it too')}</Button>
            </>
          )}
        </>
      }
    >
      <p className="text-sm">
        {isReview
          ? t('Production only accepts versions that were already built on a preview environment.')
          : t('Your content uses these items, and the environment does not have them yet. Without them, that part will be missing on the site.')}
      </p>
      <ul className="flex flex-col gap-2 text-sm">
        {problem.issues.map((issue) => (
          <li key={`${issue.environmentId}-${issue.type}-${issue.key}`} className="rounded-lg border border-border p-3">
            <strong>{issue.title}</strong>{' '}
            <span className="text-muted-foreground">
              · {contentTypeLabel(t, issue.type)} · v{issue.version} · {issue.environmentName}
            </span>
            {issue.reason && <p className="mt-1 text-muted-foreground">{reviewReasonLabel(t, issue.reason)}</p>}
          </li>
        ))}
      </ul>
      {canOverride && (
        <label className="flex flex-col gap-2 text-sm">
          {t('As an administrator you can send it anyway. The reason is saved in the history.')}
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={1000}
            rows={2}
            placeholder={t('Reason (required)')}
            className="w-full rounded-lg border border-border bg-background px-3 py-2"
          />
        </label>
      )}
    </Modal>
  )
}
