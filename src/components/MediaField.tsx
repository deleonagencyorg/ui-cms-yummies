import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import type { MultimediaResponse } from '@/actions/multimedia'
import MediaPicker, { type MediaUrlVariant } from '@/components/MediaPicker'
import { Button } from '@/shared/components/atoms/button'
import { CloseIcon, PhotoIcon } from '@/shared/components/atoms/icons'
import { FormField } from '@/shared/components/molecules/form_field'

interface MediaFieldProps {
  label: string
  value: string
  /** Gets an empty string when the file is cleared. */
  onChange: (url: string, media?: MultimediaResponse, variant?: MediaUrlVariant) => void
  pickerTitle?: string
  hint?: string
  /** One line: no file path under the buttons. */
  compact?: boolean
}

/** Form field that holds the URL of a file from the media library. */
export default function MediaField({ label, value, onChange, pickerTitle, hint, compact = false }: MediaFieldProps) {
  const { t } = useTranslation()
  const [picking, setPicking] = useState(false)

  return (
    <FormField label={label} hint={hint}>
      <div className="flex items-center gap-3">
        {value && (
          <img
            src={value}
            alt=""
            className={`shrink-0 rounded-lg border border-border bg-background object-contain ${compact ? 'size-10' : 'size-16'}`}
          />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-1">
            <Button variant="secondary" iconLeft={<PhotoIcon />} onClick={() => setPicking(true)}>
              {compact ? t("Select") : t("Select from Media")}
            </Button>
            {value && (
              <Button
                variant="ghost"
                iconOnly
                iconLeft={<CloseIcon />}
                aria-label={`${t("Clear")}: ${label}`}
                title={t("Clear")}
                onClick={() => onChange('')}
              />
            )}
          </div>
          {value && !compact && <p className="truncate text-xs text-muted-foreground" title={value}>{value}</p>}
        </div>
      </div>

      {picking &&
        createPortal(
          // The picker has its own upload form. React would pass its submit on
          // to the form this field is in.
          <div onSubmit={(e) => e.stopPropagation()}>
            <MediaPicker
              isOpen
              onClose={() => setPicking(false)}
              onSelect={(media, variant) => onChange(media.originalUrl, media, variant)}
              currentUrl={value}
              title={pickerTitle}
            />
          </div>,
          document.body,
        )}
    </FormField>
  )
}
