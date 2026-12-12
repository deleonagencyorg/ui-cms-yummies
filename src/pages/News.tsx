import { useEffect, useMemo, useState } from 'react'
import { DeleteEverywhereNotice, DeployTargets, SaveLabel } from '@/components/content-deploy'
import { languageLabel, useContentLanguage, usePrefillLanguage } from '@/lib/contentLanguage'
import ModulePage from '@/components/ModulePage'
import Pagination from '@/components/Pagination'
import MediaPicker from '@/components/MediaPicker'
import { MediaUrlPreview } from '@/components/MediaPreview'
import RichTextEditor from '@/components/RichTextEditor'
import type { MultimediaResponse } from '@/actions/multimedia'
import { useTranslation } from 'react-i18next'
import { RelationField } from '@/components/RelationPicker'
import { useNews } from '@/queries/news'
import { useLanguages } from '@/queries/languages'
import { useBrands } from '@/queries/brands'
import { useCreateNews, useUpdateNews, useDeleteNews } from '@/mutations/news'
import type { NewsResponse } from '@/actions/news'
import { useSite } from '@/contexts/SiteContext'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from '@tanstack/react-table'

const columnHelper = createColumnHelper<NewsResponse>()

interface NewsFormData {
  title: string
  slug: string
  subtitle: string
  image: string
  imageMobile: string
  previewImage: string
  video: string
  gallery: string[]
  galleryMobile: string[]
  content: string
  excerpt: string
  category: string
  tags: string[]
  author: string
  publishedAt: string
  isPublished: boolean
  isFeatured: boolean
  languageCode: string
  brandIds: string[]
}

const initialFormData: NewsFormData = {
  title: '',
  slug: '',
  subtitle: '',
  image: '',
  imageMobile: '',
  previewImage: '',
  gallery: [],
  galleryMobile: [],
  video: '',
  content: '',
  excerpt: '',
  category: '',
  tags: [],
  author: '',
  publishedAt: '',
  isPublished: false,
  isFeatured: false,
  languageCode: '',
  brandIds: [],
}

type MediaPickerTarget =
  | { type: 'image' }
  | { type: 'imageMobile' }
  | { type: 'preview' }
  | { type: 'video' | 'all' }
  | { type: 'gallery'; index?: number }
  | { type: 'galleryMobile'; index?: number }

function NewsPageContent() {
  const { t } = useTranslation()
  const { selectedSiteId } = useSite()
  const languageCode = useContentLanguage()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  useEffect(() => {
    setPage(1)
  }, [languageCode])
  const [searchTitle, setSearchTitle] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterPublished, setFilterPublished] = useState<string>('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [selectedNews, setSelectedNews] = useState<NewsResponse | null>(null)
  const [formData, setFormData] = useState<NewsFormData>(initialFormData)
  usePrefillLanguage(formData.languageCode, setFormData)

  // Media picker state
  const [mediaPickerTarget, setMediaPickerTarget] = useState<MediaPickerTarget | null>(null)

  const { data, isLoading, error } = useNews({
    siteId: selectedSiteId || undefined,
    page,
    pageSize,
    title: searchTitle || undefined,
    category: filterCategory || undefined,
    languageCode: languageCode || undefined,
    isPublished: filterPublished === '' ? undefined : filterPublished === 'true',
  }, { enabled: !!selectedSiteId })
  const { data: languagesData } = useLanguages({ page: 1, pageSize: 100, isActive: true })
  const { data: brandsData } = useBrands({ page: 1, pageSize: 100 })
  const createMutation = useCreateNews()
  const updateMutation = useUpdateNews()
  const deleteMutation = useDeleteNews()

  const openEditModal = (news: NewsResponse) => {
    setSelectedNews(news)
    setFormData({
      title: news.title,
      slug: news.slug,
      subtitle: news.subtitle || '',
      image: news.image || '',
      imageMobile: news.imageMobile || '',
      previewImage: news.previewImage || '',
      video: news.video || '',
      gallery: news.gallery || [],
      galleryMobile: news.galleryMobile || [],
      content: news.content || '',
      excerpt: news.excerpt || '',
      category: news.category || '',
      tags: news.tags || [],
      author: news.author || '',
      publishedAt: toLocalInput(news.publishedAt),
      isPublished: news.isPublished,
      isFeatured: news.isFeatured,
      languageCode: news.languageCode,
      brandIds: news.brands?.map((b) => b.id) || [],
    })
    setIsEditModalOpen(true)
  }

  const openDeleteModal = (news: NewsResponse) => {
    setSelectedNews(news)
    setIsDeleteModalOpen(true)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<NewsResponse, any>[]>(
    () => [
      columnHelper.accessor('title', {
        header: t("Title"),
        cell: (info) => (
          <span className="text-sm font-medium text-card-foreground">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('image', {
        header: t("Image"),
        cell: (info) => {
          const url = info.getValue()
          return url ? (
            <img src={url} alt={t("News")} className="h-10 w-10 object-cover rounded" />
          ) : (
            <span className="text-sm text-muted-foreground">-</span>
          )
        },
      }),
      columnHelper.accessor('category', {
        header: t("Category"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {info.getValue() || '-'}
          </span>
        ),
      }),
      columnHelper.accessor('author', {
        header: t("Author"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {info.getValue() || '-'}
          </span>
        ),
      }),
      columnHelper.accessor('isPublished', {
        header: t("Status"),
        cell: (info) => (
          <span
            className={`px-2 py-1 text-xs rounded-full ${
              info.getValue()
                ? 'bg-green-100 text-green-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}
          >
            {info.getValue() ? t("Published") : t("Draft")}
          </span>
        ),
      }),
      columnHelper.accessor('isFeatured', {
        header: t("Featured"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {info.getValue() ? <StarIcon className="w-5 h-5 text-yellow-500" /> : '-'}
          </span>
        ),
      }),
      columnHelper.accessor('languageCode', {
        header: t("Language"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground font-mono">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('createdAt', {
        header: t("Created At"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {new Date(info.getValue()).toLocaleDateString()}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="text-right block">{t("Actions")}</span>,
        cell: ({ row }) => (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => openEditModal(row.original)}
              className="text-primary hover:text-primary/80"
              title={t("Edit")}
            >
              <EditIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => openDeleteModal(row.original)}
              className="text-red-600 hover:text-red-800"
              title={t("Delete")}
            >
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSiteId) return
    try {
      await createMutation.mutateAsync({
        siteId: selectedSiteId,
        title: formData.title,
        slug: formData.slug,
        subtitle: formData.subtitle || undefined,
        image: formData.image || undefined,
        imageMobile: formData.imageMobile || undefined,
        previewImage: formData.previewImage || undefined,
        video: formData.video,
        gallery: formData.gallery.length > 0 ? formData.gallery : undefined,
        galleryMobile: formData.galleryMobile.length > 0 ? formData.galleryMobile : undefined,
        content: formData.content || undefined,
        excerpt: formData.excerpt || undefined,
        category: formData.category || undefined,
        tags: formData.tags.length > 0 ? formData.tags : undefined,
        author: formData.author || undefined,
        publishedAt: formData.publishedAt ? new Date(formData.publishedAt).toISOString() : undefined,
        isPublished: formData.isPublished,
        isFeatured: formData.isFeatured,
        languageCode: formData.languageCode,
        brandIds: formData.brandIds.length > 0 ? formData.brandIds : undefined,
      })
      setIsCreateModalOpen(false)
      setFormData(initialFormData)
    } catch (err) {
      console.error('Failed to create news:', err)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedNews) return
    try {
      await updateMutation.mutateAsync({
        id: selectedNews.id,
        data: {
          title: formData.title,
          slug: formData.slug,
          subtitle: formData.subtitle || undefined,
          image: formData.image || undefined,
          imageMobile: formData.imageMobile || undefined,
          previewImage: formData.previewImage || undefined,
          video: formData.video,
          gallery: formData.gallery,
          galleryMobile: formData.galleryMobile,
          content: formData.content || undefined,
          excerpt: formData.excerpt || undefined,
          category: formData.category || undefined,
          tags: formData.tags,
          author: formData.author || undefined,
          publishedAt: formData.publishedAt ? new Date(formData.publishedAt).toISOString() : undefined,
          isPublished: formData.isPublished,
          isFeatured: formData.isFeatured,
          languageCode: formData.languageCode,
          brandIds: formData.brandIds,
        },
      })
      setIsEditModalOpen(false)
      setSelectedNews(null)
      setFormData(initialFormData)
    } catch (err) {
      console.error('Failed to update news:', err)
    }
  }

  const handleDelete = async () => {
    if (!selectedNews) return
    try {
      await deleteMutation.mutateAsync(selectedNews.id)
      setIsDeleteModalOpen(false)
      setSelectedNews(null)
    } catch (err) {
      console.error('Failed to delete news:', err)
    }
  }

  // Media picker handlers
  const handleMediaSelect = (media: MultimediaResponse, _variant?: string) => {
    if (!mediaPickerTarget) return

    if (mediaPickerTarget.type === 'image') {
      setFormData((prev) => ({ ...prev, image: media.originalUrl }))
    } else if (mediaPickerTarget.type === 'imageMobile') {
      setFormData((prev) => ({ ...prev, imageMobile: media.originalUrl }))
    } else if (mediaPickerTarget.type === 'preview') {
      setFormData((prev) => ({ ...prev, previewImage: media.originalUrl }))
    }
    else if (mediaPickerTarget.type === 'video' || mediaPickerTarget.type === 'all') {
      setFormData((prev) => ({ ...prev, video: media.externalUrl || media.originalUrl }))
    } 
    else if (mediaPickerTarget.type === 'gallery' || mediaPickerTarget.type === 'galleryMobile') {
      const field = mediaPickerTarget.type
      if (mediaPickerTarget.index !== undefined) {
        setFormData((prev) => ({
          ...prev,
          [field]: prev[field].map((g, i) =>
            i === mediaPickerTarget.index ? media.originalUrl : g
          ),
        }))
      } else {
        setFormData((prev) => ({
          ...prev,
          [field]: [...prev[field], media.originalUrl],
        }))
      }
    }
    setMediaPickerTarget(null)
  }

  // Gallery handlers
  const removeGalleryImage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index),
    }))
  }

  const removeGalleryMobileImage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      galleryMobile: prev.galleryMobile.filter((_, i) => i !== index),
    }))
  }

  // Tags handlers
  const addTag = () => {
    setFormData((prev) => ({
      ...prev,
      tags: [...prev.tags, ''],
    }))
  }

  const removeTag = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((_, i) => i !== index),
    }))
  }

  const updateTag = (index: number, value: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.map((tag, i) => (i === index ? value : tag)),
    }))
  }

  const newsCategories = [...new Set((data?.data ?? []).map((item) => item.category).filter(Boolean))]

  return (
    <>
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-lg border border-border p-6">
          {/* Header */}
          <div className="flex items-center justify-end mb-6">
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              <PlusIcon className="w-5 h-5" />
              {t("Create News")}
            </button>
          </div>

          {/* Filters */}
          <div className="mb-6 flex flex-wrap gap-4">
            <input
              type="text"
              placeholder={t("Search news...")}
              value={searchTitle}
              onChange={(e) => {
                setSearchTitle(e.target.value)
                setPage(1)
              }}
              className="flex-1 min-w-48 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="text"
              placeholder={t("Filter by category...")}
              value={filterCategory}
              list="news-categories"
              onChange={(e) => {
                setFilterCategory(e.target.value)
                setPage(1)
              }}
              className="w-48 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <datalist id="news-categories">
              {newsCategories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
            <select
              value={filterPublished}
              onChange={(e) => {
                setFilterPublished(e.target.value)
                setPage(1)
              }}
              className="px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">{t("All Status")}</option>
              <option value="true">{t("Published")}</option>
              <option value="false">{t("Draft")}</option>
            </select>
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">{t("Loading news...")}</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-500">{t("Failed to load news")}</p>
            </div>
          ) : !data?.data.length ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">{t("No news found")}</p>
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
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext()
                                )}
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

              {/* Pagination */}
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

      {/* Create Modal */}
      {isCreateModalOpen && (
        <NewsFormModal
          title={t("Create News")}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleCreate}
          onClose={() => {
            setIsCreateModalOpen(false)
            setFormData(initialFormData)
          }}
          isSubmitting={createMutation.isPending}
          submitLabel={t("Create")}
          languages={languagesData?.data || []}
          brands={brandsData?.data || []}
          onOpenMediaPicker={setMediaPickerTarget}
          onRemoveGalleryImage={removeGalleryImage}
          onRemoveGalleryMobileImage={removeGalleryMobileImage}
          onAddTag={addTag}
          onRemoveTag={removeTag}
          onUpdateTag={updateTag}
        />
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedNews && (
        <NewsFormModal
          title={t("Edit News")}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleEdit}
          itemKey={selectedNews.id}
          onClose={() => {
            setIsEditModalOpen(false)
            setSelectedNews(null)
            setFormData(initialFormData)
          }}
          isSubmitting={updateMutation.isPending}
          submitLabel={t("Update")}
          languages={languagesData?.data || []}
          brands={brandsData?.data || []}
          onOpenMediaPicker={setMediaPickerTarget}
          onRemoveGalleryImage={removeGalleryImage}
          onRemoveGalleryMobileImage={removeGalleryMobileImage}
          onAddTag={addTag}
          onRemoveTag={removeTag}
          onUpdateTag={updateTag}
        />
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && selectedNews && (
        <Modal
          title={t("Delete News")}
          onClose={() => {
            setIsDeleteModalOpen(false)
            setSelectedNews(null)
          }}
        >
          <div className="space-y-4">
            <p className="text-card-foreground">
              {t("Are you sure you want to delete the news article \"")}<strong>{selectedNews.title}</strong>{t("\"? This action cannot be undone.")}
            </p>
            <DeleteEverywhereNotice type="news" itemKey={selectedNews.id} />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false)
                  setSelectedNews(null)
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

      {/* Media Picker */}
      <MediaPicker
        isOpen={mediaPickerTarget !== null}
        onClose={() => setMediaPickerTarget(null)}
        onSelect={handleMediaSelect}
        title={t("Select Image")}
      />
    </>
  )
}

/** The date field shows local time without a zone; the API needs the zone. */
function toLocalInput(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export default function News() {
  const { t } = useTranslation()

  return (
    <ModulePage
      title={t('nav.news')}
      description={t("Manage your news articles")}
      tabs={[{ key: 'news', label: t('nav.news'), content: <NewsPageContent /> }]}
    />
  )
}

// News Form Modal Component
interface NewsFormModalProps {
  title: string
  formData: NewsFormData
  setFormData: React.Dispatch<React.SetStateAction<NewsFormData>>
  onSubmit: (e: React.FormEvent) => void
  itemKey?: string
  onClose: () => void
  isSubmitting: boolean
  submitLabel: string
  languages: { code: string; name: string; nativeName: string }[]
  brands: { id: string; name: string }[]
  onOpenMediaPicker: (target: MediaPickerTarget) => void
  onRemoveGalleryImage: (index: number) => void
  onRemoveGalleryMobileImage: (index: number) => void
  onAddTag: () => void
  onRemoveTag: (index: number) => void
  onUpdateTag: (index: number, value: string) => void
}

function NewsFormModal({
  title,
  formData,
  setFormData,
  onSubmit,
  itemKey,
  onClose,
  isSubmitting,
  submitLabel,
  languages,
  brands,
  onOpenMediaPicker,
  onRemoveGalleryImage,
  onRemoveGalleryMobileImage,
  onAddTag,
  onRemoveTag,
  onUpdateTag,
}: NewsFormModalProps) {
  const { t } = useTranslation()
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl max-w-4xl w-full border border-border max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
          <h3 className="text-lg font-semibold text-card-foreground">{title}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <XIcon className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={onSubmit} className="p-6 space-y-6">
          {/* Basic Info Section */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-card-foreground border-b border-border pb-2">
              {t("Basic Information")}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Title *")}
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  maxLength={255}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder={t("News title")}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Slug *")}
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  required
                  maxLength={255}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="news-slug"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Language *")}
                </label>
                <select
                  value={formData.languageCode}
                  onChange={(e) => setFormData({ ...formData, languageCode: e.target.value })}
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
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Subtitle")}
                </label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  maxLength={255}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder={t("Optional subtitle")}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Category")}
                </label>
                <input
                  type="text"
                  value={formData.category}
                  list="news-categories"
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  maxLength={100}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder={t("e.g., Announcements")}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Author")}
                </label>
                <input
                  type="text"
                  value={formData.author}
                  onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                  maxLength={100}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder={t("Author name")}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Published At")}
                </label>
                <input
                  type="datetime-local"
                  value={formData.publishedAt}
                  onChange={(e) => setFormData({ ...formData, publishedAt: e.target.value })}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPublished}
                    onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                    className="w-4 h-4 rounded border-border focus:ring-primary"
                  />
                  <span className="text-sm text-card-foreground">{t("Published")}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                    className="w-4 h-4 rounded border-border focus:ring-primary"
                  />
                  <span className="text-sm text-card-foreground">{t("Featured")}</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Excerpt")}
              </label>
              <textarea
                value={formData.excerpt}
                onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                rows={2}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder={t("Short summary of the news article")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Content")}
              </label>
              <RichTextEditor
                value={formData.content}
                onChange={(html) => setFormData({ ...formData, content: html })}
                placeholder={t("Full content of the news article")}
              />
            </div>
          </div>

          {/* Images Section */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-card-foreground border-b border-border pb-2">
              {t("Images")}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Desktop image")}
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenMediaPicker({ type: 'image' })}
                    className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80 transition-colors flex items-center gap-2"
                  >
                    <PhotoIcon className="w-5 h-5" />
                    {t("Select")}
                  </button>
                  {formData.image && (
                    <>
                      <img
                        src={formData.image}
                        alt={t("News")}
                        className="w-12 h-12 object-cover rounded border border-border"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image: '' })}
                        className="p-2 text-red-600 hover:text-red-800"
                      >
                        <XIcon className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  {t("Mobile image")}
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenMediaPicker({ type: 'imageMobile' })}
                    className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80 transition-colors flex items-center gap-2"
                  >
                    <PhotoIcon className="w-5 h-5" />
                    {t("Select")}
                  </button>
                  {formData.imageMobile && (
                    <>
                      <img
                        src={formData.imageMobile}
                        alt={t("News Mobile")}
                        className="w-12 h-12 object-cover rounded border border-border"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, imageMobile: '' })}
                        className="p-2 text-red-600 hover:text-red-800"
                      >
                        <XIcon className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Preview image")}
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenMediaPicker({ type: 'preview' })}
                  className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80 transition-colors flex items-center gap-2"
                >
                  <PhotoIcon className="w-5 h-5" />
                  {t("Select")}
                </button>
                {formData.previewImage && (
                  <>
                    <img
                      src={formData.previewImage}
                      alt={t("Preview image")}
                      className="w-12 h-12 object-cover rounded border border-border"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, previewImage: '' })}
                      className="p-2 text-red-600 hover:text-red-800"
                    >
                      <XIcon className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Video Section */}
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Video")}
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenMediaPicker({ type: 'all' })}
                  className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80 transition-colors flex items-center gap-2"
                >
                  <VideoIcon className="w-5 h-5" />
                  {t("Select")}
                </button>
                {formData.video && (
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, video: '' })}
                    className="p-2 text-red-600 hover:text-red-800"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                )}
              </div>
              {formData.video && (
                <div className="relative grid mt-3 w-full max-w-md aspect-video overflow-hidden rounded-lg border border-border bg-secondary">
                  <MediaUrlPreview url={formData.video} controls className="w-full h-full object-contain" />
                </div>
              )}
            </div>

            {/* Gallery */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-card-foreground">{t("Gallery desktop")}</label>
                <button
                  type="button"
                  onClick={() => onOpenMediaPicker({ type: 'gallery' })}
                  className="px-3 py-1 text-sm bg-secondary text-foreground rounded-lg hover:bg-secondary/80 flex items-center gap-1"
                >
                  <PlusIcon className="w-4 h-4" />
                  {t("Add Image")}
                </button>
              </div>
              {formData.gallery.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4 border border-dashed border-border rounded-lg">
                  {t("No gallery images added")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {formData.gallery.map((img, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={img}
                        alt={`Gallery ${index + 1}`}
                        className="w-20 h-20 object-cover rounded border border-border"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveGalleryImage(index)}
                        className="absolute -top-2 -right-2 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <XIcon className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-card-foreground">{t("Gallery mobile")}</label>
                <button
                  type="button"
                  onClick={() => onOpenMediaPicker({ type: 'galleryMobile' })}
                  className="px-3 py-1 text-sm bg-secondary text-foreground rounded-lg hover:bg-secondary/80 flex items-center gap-1"
                >
                  <PlusIcon className="w-4 h-4" />
                  {t("Add Image")}
                </button>
              </div>
              {formData.galleryMobile.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4 border border-dashed border-border rounded-lg">
                  {t("No gallery images added")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {formData.galleryMobile.map((img, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={img}
                        alt={`Gallery mobile ${index + 1}`}
                        className="w-20 h-20 object-cover rounded border border-border"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveGalleryMobileImage(index)}
                        className="absolute -top-2 -right-2 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <XIcon className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Tags Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h4 className="text-sm font-semibold text-card-foreground">{t("Tags")}</h4>
              <button
                type="button"
                onClick={onAddTag}
                className="px-3 py-1 text-sm bg-secondary text-foreground rounded-lg hover:bg-secondary/80 flex items-center gap-1"
              >
                <PlusIcon className="w-4 h-4" />
                {t("Add Tag")}
              </button>
            </div>
            {formData.tags.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">{t("No tags added")}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 px-3 py-1.5 bg-secondary/30 rounded-lg border border-border"
                  >
                    <input
                      type="text"
                      value={tag}
                      onChange={(e) => onUpdateTag(index, e.target.value)}
                      placeholder={t("Tag")}
                      className="w-24 px-2 py-0.5 bg-background border border-border rounded text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveTag(index)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <XIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <RelationField
            label={t("Related Brands")}
            help={t("Choose brands that already exist. The brand is edited in Brands.")}
            options={brands.map((brand) => ({ id: brand.id, label: brand.name }))}
            value={formData.brandIds}
            onChange={(brandIds) => setFormData((prev) => ({ ...prev, brandIds }))}
            emptyMessage={t("No brands available")}
          />

          {/* Form Actions */}
          <DeployTargets type="news" itemKey={itemKey} onRestored={onClose} />
          <div className="flex gap-3 justify-end pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-border rounded-lg hover:bg-secondary"
            >
              {t("Cancel")}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
            >
              {isSubmitting ? t("Saving...") : <SaveLabel type="news" itemKey={itemKey} fallback={submitLabel} />}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Modal Component
function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: React.ReactNode
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl max-w-md w-full border border-border">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h3 className="text-lg font-semibold text-card-foreground">{title}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <XIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

// Icons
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

function StarIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className={className}>
      <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
    </svg>
  )
}

function VideoIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}