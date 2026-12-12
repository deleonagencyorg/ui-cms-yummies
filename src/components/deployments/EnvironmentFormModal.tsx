import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from '@/components/Modal'
import type {
  CreateSiteEnvironmentRequest,
  EnvironmentKind,
  SiteEnvironmentResponse,
  UpdateSiteEnvironmentRequest,
} from '@/actions/site-environments'
import { useCreateSiteEnvironment, useUpdateSiteEnvironment } from '@/mutations/site-environments'
import { slugify } from './format'

interface Props {
  siteId: string
  /** Edit this environment; omit to create one. */
  environment?: SiteEnvironmentResponse
  /** With content per environment: the ones a new environment can start from. */
  copyFrom?: SiteEnvironmentResponse[]
  onClose: () => void
}

const inputClass =
  'w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary'
const labelClass = 'block text-sm font-medium text-card-foreground mb-2'
const hintClass = 'mt-1 text-xs text-muted-foreground'

export default function EnvironmentFormModal({ siteId, environment, copyFrom, onClose }: Props) {
  const { t } = useTranslation()
  const isEdit = !!environment

  const [name, setName] = useState(environment?.name ?? '')
  const [key, setKey] = useState(environment?.key ?? '')
  const [keyTouched, setKeyTouched] = useState(isEdit)
  const [kind, setKind] = useState<EnvironmentKind>(environment?.kind ?? 'preview')
  const [url, setUrl] = useState(environment?.url ?? '')
  const [vercelProjectId, setVercelProjectId] = useState(environment?.vercelProjectId ?? '')
  const [vercelTeamId, setVercelTeamId] = useState(environment?.vercelTeamId ?? '')
  const [gitBranch, setGitBranch] = useState(environment?.gitBranch ?? '')
  const [deployHookUrl, setDeployHookUrl] = useState('')
  const [clearDeployHook, setClearDeployHook] = useState(false)
  const [requiresReview, setRequiresReview] = useState(environment?.requiresReview ?? false)
  const [isActive, setIsActive] = useState(environment?.isActive ?? true)
  const [sortOrder, setSortOrder] = useState(environment?.sortOrder ?? 0)

  const [copyFromId, setCopyFromId] = useState('')

  const createMutation = useCreateSiteEnvironment({ onSuccess: onClose })
  const updateMutation = useUpdateSiteEnvironment({ onSuccess: onClose })
  const isPending = createMutation.isPending || updateMutation.isPending

  const handleKindChange = (next: EnvironmentKind) => {
    setKind(next)
    // Production defaults to requiring review; previews never need it.
    if (!isEdit) setRequiresReview(next === 'production')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isEdit) {
      const data: UpdateSiteEnvironmentRequest = {
        name,
        key,
        kind,
        url,
        vercelProjectId,
        vercelTeamId,
        gitBranch,
        requiresReview: kind === 'production' ? requiresReview : false,
        isActive,
        sortOrder,
      }
      if (clearDeployHook) data.clearDeployHook = true
      else if (deployHookUrl.trim()) data.deployHookUrl = deployHookUrl.trim()
      updateMutation.mutate({ siteId, envId: environment.id, data })
    } else {
      const data: CreateSiteEnvironmentRequest = {
        name,
        key,
        kind,
        url: url || undefined,
        vercelProjectId: vercelProjectId || undefined,
        vercelTeamId: vercelTeamId || undefined,
        gitBranch: gitBranch || undefined,
        deployHookUrl: deployHookUrl.trim() || undefined,
        requiresReview: kind === 'production' ? requiresReview : false,
        isActive,
        sortOrder,
        copyFromEnvironmentId: copyFromId || undefined,
      }
      createMutation.mutate({ siteId, data })
    }
  }

  return (
    <Modal
      title={isEdit ? t('Edit environment') : t('Add environment')}
      onClose={onClose}
      maxWidth="max-w-2xl"
      scrollBody
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>{t('Name *')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!keyTouched) setKey(slugify(e.target.value))
              }}
              required
              maxLength={100}
              placeholder={t('Staging')}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>{t('Key *')}</label>
            <input
              type="text"
              value={key}
              onChange={(e) => {
                setKeyTouched(true)
                setKey(slugify(e.target.value))
              }}
              required
              maxLength={50}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              placeholder="staging"
              className={inputClass}
            />
            <p className={hintClass}>{t('Unique per site. Lowercase letters, numbers and dashes.')}</p>
            {copyFrom && <p className={hintClass}>{t('The site sends this key to read its content (PUBLIC_CMS_ENV in Vercel).')}</p>}
          </div>
          <div>
            <label className={labelClass}>{t('Type *')}</label>
            <select
              value={kind}
              onChange={(e) => handleKindChange(e.target.value as EnvironmentKind)}
              className={inputClass}
            >
              <option value="preview">{t('Preview (staging, QA…)')}</option>
              <option value="production">{t('Production')}</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>{t('URL')}</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              maxLength={500}
              placeholder="https://staging.example.com"
              className={inputClass}
            />
            <p className={hintClass}>{t('Where this environment is published. Editors open it to review changes.')}</p>
          </div>
        </div>

        {!isEdit && !!copyFrom && (
          <div>
            <label className={labelClass} htmlFor="copy-from">{t('Start with the content of')}</label>
            <select id="copy-from" value={copyFromId} onChange={(e) => setCopyFromId(e.target.value)} className={inputClass}>
              <option value="">{t('The current draft (everything saved)')}</option>
              {copyFrom.map((env) => (
                <option key={env.id} value={env.id}>{env.name}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <h4 className="text-sm font-semibold text-card-foreground mb-3">{t('Vercel')}</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>{t('Project ID')}</label>
              <input
                type="text"
                value={vercelProjectId}
                onChange={(e) => setVercelProjectId(e.target.value)}
                maxLength={100}
                placeholder="prj_…"
                className={inputClass}
              />
              <p className={hintClass}>{t('Needed to follow the build status.')}</p>
            </div>
            <div>
              <label className={labelClass}>{t('Git branch')}</label>
              <input
                type="text"
                value={gitBranch}
                onChange={(e) => setGitBranch(e.target.value)}
                maxLength={255}
                placeholder="staging"
                className={inputClass}
              />
              <p className={hintClass}>{t('The branch the deploy hook builds.')}</p>
            </div>
            <div>
              <label className={labelClass}>{t('Team ID (optional)')}</label>
              <input
                type="text"
                value={vercelTeamId}
                onChange={(e) => setVercelTeamId(e.target.value)}
                maxLength={100}
                placeholder="team_…"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>{t('Deploy hook URL')}</label>
              <input
                type="password"
                autoComplete="off"
                value={deployHookUrl}
                onChange={(e) => {
                  setDeployHookUrl(e.target.value)
                  if (e.target.value) setClearDeployHook(false)
                }}
                maxLength={500}
                placeholder={
                  environment?.deployHookConfigured
                    ? t('Configured (…{{hint}}). Leave empty to keep it.', { hint: environment.deployHookHint ?? '' })
                    : 'https://api.vercel.com/v1/integrations/deploy/…'
                }
                className={inputClass}
              />
              <p className={hintClass}>
                {t('Vercel → Project → Settings → Git → Deploy Hooks. It is stored encrypted and never shown again.')}
              </p>
              {environment?.deployHookConfigured && (
                <label className="mt-2 flex items-center gap-2 text-sm text-card-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clearDeployHook}
                    onChange={(e) => {
                      setClearDeployHook(e.target.checked)
                      if (e.target.checked) setDeployHookUrl('')
                    }}
                    className="w-4 h-4"
                  />
                  {t('Remove the stored deploy hook')}
                </label>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {kind === 'production' && (
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={requiresReview}
                onChange={(e) => setRequiresReview(e.target.checked)}
                className="w-4 h-4 mt-0.5"
              />
              <span className="text-sm text-card-foreground">
                {t('Require review on a preview first')}
                <span className="block text-xs text-muted-foreground">
                  {t('Production can only be deployed after a preview was built with the same content and someone confirms they reviewed it.')}
                </span>
              </span>
            </label>
          )}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-sm text-card-foreground">{t('Active')}</span>
          </label>
          <div className="max-w-40">
            <label className={labelClass}>{t('Order')}</label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex gap-3 justify-end pt-2 border-t border-border">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-border rounded-lg hover:bg-secondary">
            {t('Cancel')}
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
          >
            {isPending ? t('Saving...') : isEdit ? t('Update') : t('Create')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
