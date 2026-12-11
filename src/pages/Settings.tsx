import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { toast } from 'sonner'
import type { UpdateBrandingRequest } from '@/actions/branding'
import BrandLogo from '@/components/BrandLogo'
import { PERMISSIONS } from '@/constants/permissions'
import { resolveBranding } from '@/contexts/BrandingContext'
import { useUpdateBranding } from '@/mutations/branding'
import { useBrandingQuery } from '@/queries/branding'
import { usePermission } from '@/queries/permissions'
import { Button } from '@/shared/components/atoms/button'
import { Card } from '@/shared/components/atoms/card'
import { Input } from '@/shared/components/atoms/input'
import { PageLoader } from '@/shared/components/atoms/spinner'
import { EmptyState } from '@/shared/components/molecules/empty_state'
import { FormField } from '@/shared/components/molecules/form_field'
import { PageHeader } from '@/shared/components/molecules/page_header'
import { SaveBar } from '@/shared/components/organisms/save_bar'

// The API's limits (services/branding.service.go).
const MAX_NAME = 60
const MAX_BYTES = 2 * 1024 * 1024
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

/** A file not uploaded yet, with an address to show it. Null is back to the default. */
type Picked = { file: File; url: string } | null

/** The CMS's own name, logo and tab icon. */
export default function Settings() {
  const { t } = useTranslation()
  const { allowed, isLoading } = usePermission(PERMISSIONS.MANAGE_BRANDING)
  const { data: saved, isPending, refetch } = useBrandingQuery()
  const update = useUpdateBranding()
  /** Only what was changed here. */
  const [changes, setChanges] = useState<{ name?: string; logo?: Picked; favicon?: Picked }>({})

  if (isLoading || (allowed && isPending)) return <PageLoader />
  if (!allowed) return <Navigate to="/profile" replace />

  const header = (
    <PageHeader title={t('Settings')} description={t('The name and logo of the CMS, for every user and on the login page.')} />
  )
  if (!saved) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {header}
        <EmptyState
          title={t('The branding could not be loaded')}
          description={t('Check that the API is up to date and try again.')}
          action={<Button variant="secondary" onClick={() => refetch()}>{t('Try again')}</Button>}
        />
      </div>
    )
  }

  // Without the ones that ended up as they were.
  const name = changes.name ?? saved.name ?? ''
  const pending: UpdateBrandingRequest = {
    ...(name.trim() !== (saved.name ?? '') && { name: name.trim() }),
    ...((changes.logo || (changes.logo === null && saved.logo)) && { logo: changes.logo?.file ?? null }),
    ...((changes.favicon || (changes.favicon === null && saved.favicon)) && { favicon: changes.favicon?.file ?? null }),
  }
  const logo = changes.logo === undefined ? saved.logo : (changes.logo?.url ?? null)
  const favicon = changes.favicon === undefined ? saved.favicon : (changes.favicon?.url ?? null)
  const preview = resolveBranding({ name, logo, favicon })

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {header}

      <Card title={t('Branding')}>
        <div className="flex flex-col gap-6">
          <Input
            label={t('Name')}
            hint={t('Leave it empty to use the default name.')}
            placeholder={resolveBranding(null).name}
            maxLength={MAX_NAME}
            value={name}
            onChange={(e) => setChanges({ ...changes, name: e.target.value })}
          />
          <ImageField
            label={t('Logo')}
            hint={t('PNG, JPG or WebP, up to 2 MB. A square image with a transparent background looks best.')}
            image={<BrandLogo src={logo} />}
            hasImage={!!logo}
            onChange={(picked) => setChanges({ ...changes, logo: picked })}
          />
          <ImageField
            label={t('Browser tab icon')}
            hint={t('PNG, JPG or WebP, up to 2 MB. Use a square image: it is shown very small.')}
            image={<img src={preview.favicon} alt="" />}
            hasImage={!!favicon}
            onChange={(picked) => setChanges({ ...changes, favicon: picked })}
          />
        </div>
      </Card>

      <Card title={t('Preview')} description={t('The logo has to be readable in both themes.')}>
        <div className="grid gap-4 sm:grid-cols-2">
          {(['light', 'dark'] as const).map((theme) => (
            <div
              key={theme}
              data-theme={theme}
              className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-4 text-foreground [&_img]:size-10 [&_img]:shrink-0 [&_img]:object-contain"
            >
              <BrandLogo src={preview.logo} />
              <span className="truncate text-lg font-bold">{preview.name}</span>
              {preview.tag && (
                <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">{preview.tag}</span>
              )}
            </div>
          ))}
        </div>
      </Card>

      <SaveBar
        dirty={Object.keys(pending).length > 0}
        saving={update.isPending}
        onSave={() => update.mutate(pending, { onSuccess: () => setChanges({}) })}
        onReset={() => setChanges({})}
      />
    </div>
  )
}

interface ImageFieldProps {
  label: string
  hint: string
  image: React.ReactNode
  /** There is one to remove, not just the default. */
  hasImage: boolean
  onChange: (picked: Picked) => void
}

function ImageField({ label, hint, image, hasImage, onChange }: ImageFieldProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = (file: File | undefined) => {
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) toast.error(t('Choose a PNG, JPG or WebP image.'))
    else if (file.size > MAX_BYTES) toast.error(t('The image must be at most 2 MB and 4096 x 4096 px.'))
    else onChange({ file, url: URL.createObjectURL(file) })
  }

  return (
    <FormField label={label} hint={hint}>
      <div className="flex items-center gap-4">
        <span className="grid size-16 shrink-0 place-items-center rounded-xl border border-border bg-background p-2 [&_img]:max-h-full [&_img]:max-w-full [&_img]:object-contain">
          {image}
        </span>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            hidden
            accept={IMAGE_TYPES.join(',')}
            onChange={(e) => {
              handleFile(e.target.files?.[0])
              // So the same file can be chosen again.
              e.target.value = ''
            }}
          />
          <Button variant="secondary" aria-label={`${t('Upload')}: ${label}`} onClick={() => inputRef.current?.click()}>
            {t('Upload')}
          </Button>
          {hasImage && (
            <Button variant="ghost" aria-label={`${t('Use the default')}: ${label}`} onClick={() => onChange(null)}>
              {t('Use the default')}
            </Button>
          )}
        </div>
      </div>
    </FormField>
  )
}
