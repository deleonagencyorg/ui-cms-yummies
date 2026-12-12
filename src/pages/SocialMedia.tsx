import { useTranslation } from 'react-i18next'
import { DeleteEverywhereNotice, DeployTargets, SaveLabel } from '@/components/content-deploy'
import { languageLabel, usePrefillLanguage } from '@/lib/contentLanguage'
import { useState, useMemo, useEffect } from 'react'
import Layout from '@/components/Layout'
import Pagination from '@/components/Pagination'
import Modal from '@/components/Modal'
import TextField from '@/components/TextField'
import MediaPicker from '@/components/MediaPicker'
import { useSite } from '@/contexts/SiteContext'
import type { MultimediaResponse } from '@/actions/multimedia'
import type {
  SocialMedia,
  CreateSocialMediaRequest,
  UpdateSocialMediaRequest,
} from '@/actions/social-media'
import { useSocialMediaList } from '@/queries/social-media'
import { useLanguages } from '@/queries/languages'
import { useSites } from '@/queries/sites'
import {
  useCreateSocialMedia,
  useUpdateSocialMedia,
  useDeleteSocialMedia,
} from '@/mutations/social-media'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from '@tanstack/react-table'

const columnHelper = createColumnHelper<SocialMedia>()

const PLATFORM_SUGGESTIONS = ['facebook', 'instagram', 'tiktok', 'x', 'youtube', 'other']

interface SocialMediaFormData {
  siteId: string
  languageCode: string
  platform: string
  name: string
  url: string
  alt: string
  iconId: string | null
  iconPreviewUrl: string
  order: number
}

const createInitialFormData = (siteId = ''): SocialMediaFormData => ({
  siteId,
  languageCode: '',
  platform: '',
  name: '',
  url: '',
  alt: '',
  iconId: null,
  iconPreviewUrl: '',
  order: 0,
})

function itemToFormData(item: SocialMedia): SocialMediaFormData {
  return {
    siteId: item.siteId ?? '',
    languageCode: item.languageCode ?? '',
    platform: item.platform ?? '',
    name: item.name ?? '',
    url: item.url ?? '',
    alt: item.alt ?? '',
    iconId: item.iconId ?? null,
    iconPreviewUrl: '',
    order: item.order ?? 0,
  }
}

function formDataToPayload(
  formData: SocialMediaFormData
): CreateSocialMediaRequest & UpdateSocialMediaRequest {
  return {
    siteId: formData.siteId,
    languageCode: formData.languageCode,
    platform: formData.platform,
    name: formData.name,
    url: formData.url,
    alt: formData.alt,
    iconId: formData.iconId,
    order: Number(formData.order) || 0,
  }
}

export function SocialMediaContent() {
  const { t } = useTranslation()
  const { selectedSiteId } = useSite()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [filterPlatform, setFilterPlatform] = useState('')
  const [filterLanguage, setFilterLanguage] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<SocialMedia | null>(null)
  const [formData, setFormData] = useState<SocialMediaFormData>(createInitialFormData())
  usePrefillLanguage(formData.languageCode, setFormData)
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false)

  useEffect(() => {
    if (selectedSiteId && !formData.siteId) {
      setFormData((prev) => ({ ...prev, siteId: selectedSiteId }))
    }
  }, [selectedSiteId, formData.siteId])

  const { data, isLoading, error } = useSocialMediaList({
    page,
    pageSize,
    platform: filterPlatform || undefined,
    languageCode: filterLanguage || undefined,
    siteId: selectedSiteId || undefined,
  })
  const { data: languagesData } = useLanguages({ page: 1, pageSize: 100, isActive: true })
  const { data: sitesData } = useSites({ page: 1, pageSize: 100 })
  const createMutation = useCreateSocialMedia()
  const updateMutation = useUpdateSocialMedia()
  const deleteMutation = useDeleteSocialMedia()

  const openEditModal = (item: SocialMedia) => {
    setSelectedItem(item)
    setFormData(itemToFormData(item))
    setIsEditModalOpen(true)
  }

  const openDeleteModal = (item: SocialMedia) => {
    setSelectedItem(item)
    setIsDeleteModalOpen(true)
  }

  const handleMediaSelect = (media: MultimediaResponse) => {
    setFormData((prev) => ({ ...prev, iconId: media.id, iconPreviewUrl: media.originalUrl }))
    setIsMediaPickerOpen(false)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.siteId) return
    try {
      await createMutation.mutateAsync(formDataToPayload(formData))
      setIsCreateModalOpen(false)
      setFormData(createInitialFormData(selectedSiteId || ''))
    } catch (err) {
      console.error('Failed to create social media:', err)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedItem || !formData.siteId) return
    try {
      await updateMutation.mutateAsync({
        id: selectedItem.id,
        data: formDataToPayload(formData),
      })
      setIsEditModalOpen(false)
      setSelectedItem(null)
      setFormData(createInitialFormData(selectedSiteId || ''))
    } catch (err) {
      console.error('Failed to update social media:', err)
    }
  }

  const handleDelete = async () => {
    if (!selectedItem) return
    try {
      await deleteMutation.mutateAsync(selectedItem.id)
      setIsDeleteModalOpen(false)
      setSelectedItem(null)
    } catch (err) {
      console.error('Failed to delete social media:', err)
    }
  }

  const columns = useMemo<ColumnDef<SocialMedia, any>[]>(
    () => [
      columnHelper.accessor('platform', {
        header: t("Platform"),
        cell: (info) => (
          <span className="text-sm font-medium text-card-foreground capitalize">
            {info.getValue() || '-'}
          </span>
        ),
      }),
      columnHelper.accessor('name', {
        header: t("Name"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">{info.getValue() || '-'}</span>
        ),
      }),
      columnHelper.accessor('url', {
        header: 'URL',
        cell: (info) => {
          const url = info.getValue()
          return url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary hover:underline truncate max-w-xs block"
              title={url}
            >
              {url}
            </a>
          ) : (
            <span className="text-sm text-muted-foreground">-</span>
          )
        },
      }),
      columnHelper.accessor('order', {
        header: t("Order"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">{info.getValue() ?? 0}</span>
        ),
      }),
      columnHelper.accessor('languageCode', {
        header: t("Language"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground font-mono">{info.getValue()}</span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="text-right block">{t("Actions")}</span>,
        cell: ({ row }) => (
          <div className="flex gap-2 justify-end">
            <button onClick={() => openEditModal(row.original)} className="text-primary hover:text-primary/80" title={t("Edit")}>
              <EditIcon className="w-5 h-5" />
            </button>
            <button onClick={() => openDeleteModal(row.original)} className="text-red-600 hover:text-red-800" title={t("Delete")}>
              <DeleteIcon className="w-5 h-5" />
            </button>
          </div>
        ),
      }),
    ],
    [t]
  )

  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: data?.pagination.pageCount ?? 0,
  })

  return (
    <>
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-lg border border-border p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-card-foreground">{t("Social Media")}</h2>
              <p className="text-muted-foreground mt-1">{t("Manage social media links")}</p>
            </div>
            <button
              onClick={() => {
                if (!selectedSiteId) return
                setFormData(createInitialFormData(selectedSiteId))
                setIsCreateModalOpen(true)
              }}
              disabled={!selectedSiteId}
              title={!selectedSiteId ? t("Select a site in the sidebar first") : undefined}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <PlusIcon className="w-5 h-5" />
              {t("Create Social Media")}
            </button>
          </div>

          <div className="mb-6 flex flex-wrap gap-4">
            <select
              value={filterPlatform}
              onChange={(e) => {
                setFilterPlatform(e.target.value)
                setPage(1)
              }}
              className="w-48 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">{t("All platforms")}</option>
              {PLATFORM_SUGGESTIONS.map((p) => (
                <option key={p} value={p} className="capitalize">
                  {p}
                </option>
              ))}
            </select>
            <select
              value={filterLanguage}
              onChange={(e) => {
                setFilterLanguage(e.target.value)
                setPage(1)
              }}
              className="w-48 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">{t("All languages")}</option>
              {(languagesData?.data || []).map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {languageLabel(lang, t)}
                </option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">{t("Loading social media...")}</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-500">{t("Failed to load social media")}</p>
            </div>
          ) : !data?.data.length ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">{t("No social media links found")}</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-secondary">
                    {table.getHeaderGroups().map((headerGroup) => (
                      <tr key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <th
                            key={header.id}
                            className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(header.column.columnDef.header, header.getContext())}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody className="divide-y divide-border">
                    {table.getRowModel().rows.map((row) => (
                      <tr key={row.id} className="hover:bg-secondary/50">
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-6 py-4 whitespace-nowrap">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {data.pagination && data.pagination.pageCount > 1 && (
                <Pagination
                  currentPage={data.pagination.page}
                  pageCount={data.pagination.pageCount}
                  pageSize={pageSize}
                  totalItems={data.pagination.total}
                  onPageChange={(newPage) => setPage(newPage)}
                  onPageSizeChange={(newSize) => {
                    setPageSize(newSize)
                    setPage(1)
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>

      {isCreateModalOpen && (
        <SocialMediaFormModal
          title={t("Create Social Media")}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleCreate}
          onClose={() => {
            setIsCreateModalOpen(false)
            setFormData(createInitialFormData(selectedSiteId || ''))
          }}
          isSubmitting={createMutation.isPending}
          submitLabel={t("Create")}
          languages={languagesData?.data || []}
          sites={sitesData?.data || []}
          onOpenMediaPicker={() => setIsMediaPickerOpen(true)}
        />
      )}

      {isEditModalOpen && selectedItem && (
        <SocialMediaFormModal
          title={t("Edit Social Media")}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleEdit}
          itemKey={selectedItem.id}
          onClose={() => {
            setIsEditModalOpen(false)
            setSelectedItem(null)
            setFormData(createInitialFormData(selectedSiteId || ''))
          }}
          isSubmitting={updateMutation.isPending}
          submitLabel={t("Update")}
          languages={languagesData?.data || []}
          sites={sitesData?.data || []}
          onOpenMediaPicker={() => setIsMediaPickerOpen(true)}
        />
      )}

      {isDeleteModalOpen && selectedItem && (
        <Modal
          title={t("Delete Social Media")}
          onClose={() => {
            setIsDeleteModalOpen(false)
            setSelectedItem(null)
          }}
        >
          <div className="p-6 space-y-4">
            <p className="text-card-foreground">
              {t("Are you sure you want to delete \"")}<strong>{selectedItem.name || selectedItem.platform}</strong>
              {t("\"? This action cannot be undone.")}
            </p>
            <DeleteEverywhereNotice type="social_media" itemKey={selectedItem.id} />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false)
                  setSelectedItem(null)
                }}
                className="px-4 py-2 border border-border rounded-lg hover:bg-secondary"
              >
                {t("Cancel")}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? t("Deleting...") : t("Delete")}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <MediaPicker
        isOpen={isMediaPickerOpen}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={handleMediaSelect}
        title={t("Select Icon")}
      />
    </>
  )
}

export default function SocialMediaPage() {
  return (
    <Layout>
      <SocialMediaContent />
    </Layout>
  )
}

function SocialMediaFormModal({
  title,
  formData,
  setFormData,
  onSubmit,
  itemKey,
  onClose,
  isSubmitting,
  submitLabel,
  languages,
  sites,
  onOpenMediaPicker,
}: {
  title: string
  formData: SocialMediaFormData
  setFormData: React.Dispatch<React.SetStateAction<SocialMediaFormData>>
  onSubmit: (e: React.FormEvent) => void
  itemKey?: string
  onClose: () => void
  isSubmitting: boolean
  submitLabel: string
  languages: { code: string; name: string; nativeName: string }[]
  sites: { id: string; name: string }[]
  onOpenMediaPicker: () => void
}) {
  const { t } = useTranslation()
  const set = <K extends keyof SocialMediaFormData>(key: K, value: SocialMediaFormData[K]) =>
    setFormData({ ...formData, [key]: value })

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-2xl" scrollBody>
      <form onSubmit={onSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-card-foreground mb-2">{t("Site *")}</label>
            <select
              value={formData.siteId}
              required
              disabled
              className="w-full px-4 py-2 bg-secondary border border-border rounded-lg cursor-not-allowed opacity-75"
            >
              <option value="">{t("Select a site")}</option>
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-card-foreground mb-2">{t("Language *")}</label>
            <select
              value={formData.languageCode}
              onChange={(e) => set('languageCode', e.target.value)}
              required
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">{t("Select language")}</option>
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {languageLabel(lang, t)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-card-foreground mb-2">{t("Platform *")}</label>
            <input
              list="platform-suggestions"
              type="text"
              value={formData.platform}
              onChange={(e) => set('platform', e.target.value)}
              required
              placeholder={t("facebook, instagram, tiktok...")}
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <datalist id="platform-suggestions">
              {PLATFORM_SUGGESTIONS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>
          <TextField
            label={t("Order")}
            type="number"
            value={String(formData.order)}
            onChange={(v) => set('order', Number(v) || 0)}
          />
        </div>

        <TextField label={t("Name")} value={formData.name} onChange={(v) => set('name', v)} />
        <TextField label="URL" value={formData.url} onChange={(v) => set('url', v)} placeholder="https://..." />
        <TextField label={t("Alt Text")} value={formData.alt} onChange={(v) => set('alt', v)} />

        <div>
          <label className="block text-sm font-medium text-card-foreground mb-2">{t("Icon")}</label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenMediaPicker}
              className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80 transition-colors flex items-center gap-2"
            >
              <PhotoIcon className="w-5 h-5" />
              {t("Select Icon")}
            </button>
            {(formData.iconPreviewUrl || formData.iconId) && (
              <>
                {formData.iconPreviewUrl && (
                  <img
                    src={formData.iconPreviewUrl}
                    alt={formData.alt || t("Icon")}
                    className="w-10 h-10 object-cover rounded border border-border"
                  />
                )}
                <button
                  type="button"
                  onClick={() => set('iconId', null)}
                  className="p-2 text-red-600 hover:text-red-800"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        <DeployTargets type="social_media" itemKey={itemKey} onRestored={onClose} />
        <div className="flex justify-end gap-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-border rounded-lg hover:bg-secondary transition-colors"
          >
            {t("Cancel")}
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !formData.siteId}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? t("Saving...") : <SaveLabel type="social_media" itemKey={itemKey} fallback={submitLabel} />}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function EditIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  )
}

function DeleteIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function PhotoIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  )
}
