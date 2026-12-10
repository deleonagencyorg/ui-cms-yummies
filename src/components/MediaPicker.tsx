import { useTranslation } from 'react-i18next'
import { useState, useEffect, type FormEvent } from 'react'
import { useFolderContents, useFolderById } from '@/queries/folders'
import { useCreateFolder } from '@/mutations/folders'
import type { MultimediaResponse } from '@/actions/multimedia'
import type { FolderResponse } from '@/actions/folders'
import MediaPreview from '@/components/MediaPreview'
import MediaUploadForm from '@/components/MediaUploadForm'

export type MediaUrlVariant = 'original' | 'thumbnail' | 'seo'

interface MediaPickerProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (media: MultimediaResponse, urlVariant: MediaUrlVariant) => void
  currentUrl?: string
  title?: string
  type?: 'image' | 'gallery' | 'video' | 'all'
  uploadOnly?: boolean
  initialFolderId?: string | null
}

interface BreadcrumbItem {
  id: string | null
  name: string
}

export default function MediaPicker({
  isOpen,
  onClose,
  onSelect,
  title = 'Select Media',
  type,
  uploadOnly = false,
  initialFolderId = null,
}: MediaPickerProps) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'library' | 'upload'>(uploadOnly ? 'upload' : 'library')
  const [composingUpload, setComposingUpload] = useState(false)
  const [creatingFolder, setCreatingFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(24)
  const [searchFileName, setSearchFileName] = useState('')
  const [selectedMedia, setSelectedMedia] = useState<MultimediaResponse | null>(null)
  const [selectedVariant, setSelectedVariant] = useState<MediaUrlVariant>('original')

  // Folder navigation state
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(initialFolderId)
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([{ id: null, name: 'Root' }])

  const { data: currentFolderData } = useFolderById(currentFolderId || '', {
    enabled: !!currentFolderId,
  })

  const { data, isLoading } = useFolderContents(currentFolderId, {
    page,
    pageSize,
    fileName: searchFileName || undefined,
  })

  const createFolder = useCreateFolder({
    onSuccess: () => {
      setNewFolderName('')
      setCreatingFolder(false)
    },
  })

  // Update breadcrumbs when folder changes
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!currentFolderId) {
      setBreadcrumbs([{ id: null, name: 'Root' }])
    } else if (currentFolderData) {
      setBreadcrumbs([
        { id: null, name: 'Root' },
        { id: currentFolderData.id, name: currentFolderData.name },
      ])
    }
  }, [currentFolderId, currentFolderData])

  // Reset page when folder changes
  useEffect(() => {
    setPage(1)
  }, [currentFolderId])
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!isOpen) return null

  const navigateToFolder = (folder: FolderResponse) => {
    setCurrentFolderId(folder.id)
    setSelectedMedia(null)
    setComposingUpload(false)
  }

  const navigateToBreadcrumb = (index: number) => {
    const item = breadcrumbs[index]
    setCurrentFolderId(item.id)
    setBreadcrumbs(breadcrumbs.slice(0, index + 1))
    setSelectedMedia(null)
    setComposingUpload(false)
  }

  const resetAndClose = () => {
    setSelectedMedia(null)
    setSelectedVariant('original')
    setCurrentFolderId(initialFolderId)
    setSearchFileName('')
    setPage(1)
    setMode(uploadOnly ? 'upload' : 'library')
    setComposingUpload(false)
    setCreatingFolder(false)
    setNewFolderName('')
    setBreadcrumbs([{ id: null, name: 'Root' }])
    onClose()
  }

  const openUpload = () => {
    setMode('upload')
    setSelectedMedia(null)
    setComposingUpload(false)
  }

  const handleCreateFolder = (event: FormEvent) => {
    event.preventDefault()
    const name = newFolderName.trim()
    if (!name) return
    createFolder.mutate({ name, parentId: currentFolderId })
  }

  const handleSelect = () => {
    if (!selectedMedia) return
    onSelect(selectedMedia, selectedVariant)
    resetAndClose()
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const accept = type === 'video' ? 'video/*' : type === 'image' || type === 'gallery' ? 'image/*' : undefined

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl max-w-5xl w-full border border-border max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h3 className="text-lg font-semibold text-card-foreground">{title}</h3>
          <button
            onClick={resetAndClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {!uploadOnly && (
          <div className="px-6 pt-4 flex border border-transparent">
            <div className="flex border border-border rounded-lg p-1 w-full">
              <button
                type="button"
                onClick={() => {
                  setMode('library')
                  setComposingUpload(false)
                }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium ${mode === 'library' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
              >
                {t('Library')}
              </button>
              <button
                type="button"
                onClick={openUpload}
                className={`flex-1 py-2 rounded-lg text-sm font-medium ${mode === 'upload' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}
              >
                {t('Upload File')}
              </button>
            </div>
          </div>
        )}

        {mode === 'upload' && composingUpload && currentFolderId ? (
          <div className="p-6 overflow-y-auto">
            {currentFolderData ? (
              <MediaUploadForm
                folder={{ id: currentFolderData.id, name: currentFolderData.name }}
                accept={accept}
                onChangeFolder={() => setComposingUpload(false)}
                onCancel={resetAndClose}
                onUploaded={(media) => {
                  onSelect(media, 'original')
                  resetAndClose()
                }}
              />
            ) : (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              </div>
            )}
          </div>
        ) : (
        <>
        {/* Breadcrumbs + Search */}
        <div className="p-4 border-b border-border space-y-3">
          {/* Breadcrumbs */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm min-w-0">
              {breadcrumbs.map((crumb, index) => (
                <div key={crumb.id ?? 'root'} className="flex items-center gap-2">
                  {index > 0 && <ChevronRightIcon className="w-4 h-4 text-muted-foreground" />}
                  <button
                    onClick={() => navigateToBreadcrumb(index)}
                    className={`hover:text-primary transition-colors ${
                      index === breadcrumbs.length - 1
                        ? 'text-card-foreground font-medium'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {crumb.name}
                  </button>
                </div>
              ))}
            </div>
            {mode === 'upload' && (
              <button
                type="button"
                onClick={() => setCreatingFolder((open) => !open)}
                className="shrink-0 px-3 py-1.5 border border-border rounded-lg hover:bg-secondary text-sm flex items-center gap-2"
              >
                <FolderPlusIcon className="w-4 h-4" />
                {t('New Folder')}
              </button>
            )}
          </div>

          {mode === 'upload' && creatingFolder && (
            <form onSubmit={handleCreateFolder} className="flex gap-2">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                maxLength={255}
                required
                autoFocus
                placeholder={t('Enter folder name')}
                className="flex-1 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="submit"
                disabled={createFolder.isPending || !newFolderName.trim()}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                {createFolder.isPending ? t('Creating...') : t('Create')}
              </button>
            </form>
          )}

          {mode === 'upload' && !currentFolderId && (
            <p className="text-sm text-amber-700 dark:text-amber-400">{t('Select a folder before uploading.')}</p>
          )}

          {/* Search */}
          <input
            type="text"
            placeholder={t("Search by filename...")}
            value={searchFileName}
            onChange={(e) => {
              setSearchFileName(e.target.value)
              setPage(1)
            }}
            className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">{t("Loading media...")}</p>
            </div>
          ) : !data?.folders?.length && !data?.multimedia?.length ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">{t("This folder is empty")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {/* Folders */}
              {data?.folders?.map((folder) => (
                <div
                  key={folder.id}
                  onDoubleClick={() => navigateToFolder(folder)}
                  onClick={() => navigateToFolder(folder)}
                  className="cursor-pointer bg-background border-2 border-border rounded-lg overflow-hidden hover:shadow-lg hover:border-primary/50 transition-all"
                >
                  <div className="aspect-square bg-secondary flex items-center justify-center">
                    <FolderIcon className="w-16 h-16 text-yellow-500" />
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-card-foreground truncate" title={folder.name}>
                      {folder.name}
                    </p>
                    <p className="text-xs text-muted-foreground">{t("Folder")}</p>
                  </div>
                </div>
              ))}

              {/* Media files */}
              {data?.multimedia?.map((media) => (
                <div
                  key={media.id}
                  onClick={() => {
                    if (mode === 'upload') return
                    setSelectedMedia(media)
                  }}
                  className={`bg-background border-2 rounded-lg overflow-hidden transition-all ${
                    mode === 'upload' ? 'border-border' : 'cursor-pointer hover:shadow-lg'
                  } ${
                    mode !== 'upload' && selectedMedia?.id === media.id
                      ? 'border-primary ring-2 ring-primary'
                      : 'border-border'
                  }`}
                >
                  <div className="aspect-square relative grid bg-secondary overflow-hidden">
                    <MediaPreview media={media} />
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-card-foreground truncate" title={media.fileName}>
                      {media.fileName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {media.isExternal ? (media.provider?.toUpperCase() || t("VIDEO")) : formatFileSize(media.fileSize)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {data && data.pagination.pageCount > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1 border border-border rounded hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("Previous")}
              </button>
              <span className="px-4 py-1 text-sm text-muted-foreground">
                {t("Page")} {page} of {data.pagination.pageCount}
              </span>
              <button
                onClick={() => setPage(Math.min(data.pagination.pageCount, page + 1))}
                disabled={page === data.pagination.pageCount}
                className="px-3 py-1 border border-border rounded hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("Next")}
              </button>
            </div>
          )}
        </div>

        {/* Selected Media Preview */}
        {mode === 'library' && selectedMedia && (
          <div className="p-6 border-t border-border bg-secondary/30">
            <div className="flex gap-6">
              <div className="flex-shrink-0">
                <div className="relative grid h-32 w-32 overflow-hidden rounded-lg border border-border bg-secondary">
                  <MediaPreview media={selectedMedia} controls />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-card-foreground mb-1">{t("Selected Media")}</h4>
                <p className="text-sm text-muted-foreground truncate">{selectedMedia.fileName}</p>
                <p className="text-xs text-muted-foreground mb-2">
                  {selectedMedia.isExternal 
                    ? selectedMedia.provider?.toUpperCase() 
                    : formatFileSize(selectedMedia.fileSize)
                  }
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  {selectedMedia.originalUrl && (
                    <span className="px-2 py-0.5 bg-background border border-border rounded">{t("Original")}</span>
                  )}
                  {selectedMedia.optimizedUrl && (
                    <span className="px-2 py-0.5 bg-background border border-border rounded">{t("Optimized")}</span>
                  )}
                  {selectedMedia.thumbnailUrl && (
                    <span className="px-2 py-0.5 bg-background border border-border rounded">{t("Thumbnail")}</span>
                  )}
                  {selectedMedia.seoUrl && (
                    <span className="px-2 py-0.5 bg-background border border-border rounded">SEO</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex gap-3 justify-end p-6 border-t border-border">
          <button
            onClick={resetAndClose}
            className="px-4 py-2 border border-border rounded-lg hover:bg-secondary"
          >
            {t("Cancel")}
          </button>
          {mode === 'upload' ? (
            <button
              type="button"
              onClick={() => setComposingUpload(true)}
              disabled={!currentFolderId}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {currentFolderData ? t('Upload in {{folder}}', { folder: currentFolderData.name }) : t('Upload')}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={openUpload}
                className="px-4 py-2 border border-border rounded-lg hover:bg-secondary"
              >
                {t('Upload')}
              </button>
              <button
                onClick={handleSelect}
                disabled={!selectedMedia}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("Select")}
              </button>
            </>
          )}
        </div>
        </>
        )}
      </div>
    </div>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function FolderPlusIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10.5v6m3-3H9m4.06-7.19l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
    </svg>
  )
}

function FolderIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className={className}>
      <path d="M19.5 21a3 3 0 003-3v-9a3 3 0 00-3-3h-5.379a.75.75 0 01-.53-.22L11.47 3.66A2.25 2.25 0 009.879 3H4.5a3 3 0 00-3 3v12a3 3 0 003 3h15z" />
    </svg>
  )
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  )
}
