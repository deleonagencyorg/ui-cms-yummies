import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { multimediaActions, type MultimediaResponse } from '@/actions/multimedia'
import { FOLDER_KEYS, useFolders } from '@/queries/folders'
import { MULTIMEDIA_KEYS } from '@/queries/multimedia'

export default function MediaUploadForm({
  initialFolderId,
  accept,
  allowUrl = true,
  onUploaded,
  onCancel,
}: {
  initialFolderId?: string | null
  accept?: string
  allowUrl?: boolean
  onUploaded: (media: MultimediaResponse) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { data: folders, isLoading } = useFolders({ page: 1, pageSize: 100 })
  const [mode, setMode] = useState<'file' | 'url'>('file')
  const [file, setFile] = useState<File | null>(null)
  const [externalUrl, setExternalUrl] = useState('')
  const [altText, setAltText] = useState('')
  const [caption, setCaption] = useState('')
  const [folderId, setFolderId] = useState(initialFolderId || '')

  const upload = useMutation({
    mutationFn: multimediaActions.create,
    onSuccess: async (media) => {
      toast.success(t('File uploaded successfully!'))
      await queryClient.invalidateQueries({ queryKey: FOLDER_KEYS.contents() })
      await queryClient.invalidateQueries({ queryKey: MULTIMEDIA_KEYS.lists() })
      onUploaded(media)
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
      toast.error(message || t('Failed to upload file.'))
    },
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!folderId) {
      toast.error(t('Select a folder'))
      return
    }
    if (mode === 'file') {
      if (!file) {
        toast.error(t('Please select a file'))
        return
      }
      await upload.mutateAsync({ file, altText: altText || undefined, caption: caption || undefined, folderId })
      return
    }
    if (!externalUrl.trim()) {
      toast.error(t('Enter a valid URL.'))
      return
    }
    await upload.mutateAsync({
      externalUrl: externalUrl.trim(),
      altText: altText || undefined,
      caption: caption || undefined,
      folderId,
    })
  }

  const folderOptions = folders?.data ?? []

  return (
    <form onSubmit={submit} className="space-y-4">
      {allowUrl && (
        <div className="flex border border-border rounded-lg p-1">
          <button
            type="button"
            onClick={() => setMode('file')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'file' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
          >
            {t('Subir Archivo')}
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'url' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
          >
            {t('Pegar URL')}
          </button>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-card-foreground mb-2">{t('Folder')} *</label>
        <select
          value={folderId}
          onChange={(e) => setFolderId(e.target.value)}
          required
          disabled={isLoading || folderOptions.length === 0}
          className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">{t('Select a folder')}</option>
          {folderOptions.map((folder) => (
            <option key={folder.id} value={folder.id}>{folder.name}</option>
          ))}
        </select>
        {!isLoading && folderOptions.length === 0 && (
          <p className="text-xs text-muted-foreground mt-1">{t('Create a folder in the media library before uploading.')}</p>
        )}
      </div>

      {mode === 'file' || !allowUrl ? (
        <div>
          <label className="block text-sm font-medium text-card-foreground mb-2">{t('File *')}</label>
          <input
            type="file"
            accept={accept}
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      ) : (
        <div>
          <label className="block text-sm font-medium text-card-foreground mb-2">{t('Video URL *')}</label>
          <input
            type="url"
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            placeholder="https://youtube.com/watch?v=..."
            required
            className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-card-foreground mb-2">{t('Alt Text')}</label>
        <input
          type="text"
          value={altText}
          onChange={(e) => setAltText(e.target.value)}
          maxLength={255}
          className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {mode === 'file' && (
        <div>
          <label className="block text-sm font-medium text-card-foreground mb-2">{t('Caption')}</label>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={500}
            rows={2}
            className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      )}

      <div className="flex gap-3 justify-end pt-4 border-t border-border">
        <button type="button" onClick={onCancel} className="px-4 py-2 border border-border rounded-lg hover:bg-secondary">
          {t('Cancel')}
        </button>
        <button
          type="submit"
          disabled={upload.isPending || !folderId}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
        >
          {upload.isPending ? t('Uploading...') : mode === 'url' && allowUrl ? t('Add Video') : t('Upload')}
        </button>
      </div>
    </form>
  )
}
