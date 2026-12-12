import { useTranslation } from 'react-i18next'
import { DeleteEverywhereNotice, DeployTargets, SaveLabel } from '@/components/content-deploy'
import { languageLabel, useContentLanguage, usePrefillLanguage } from '@/lib/contentLanguage'
import { useEffect, useMemo, useState } from 'react'
import ModulePage from '@/components/ModulePage'
import Pagination from '@/components/Pagination'
import MediaPicker from '@/components/MediaPicker'
import MediaPreview from '@/components/MediaPreview'
import { useSite } from '@/contexts/SiteContext'
import { usePages } from '@/queries/pages'
import { useSites } from '@/queries/sites'
import { useLanguages } from '@/queries/languages'
import { useCreatePage, useUpdatePage, useDeletePage } from '@/mutations/pages'
import type { PageResponse, CreatePageRequest, CreatePageBannerRequest, PageBannerProduct, PageBannerType } from '@/actions/pages'
import type { MultimediaResponse } from '@/actions/multimedia'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from '@tanstack/react-table'

const columnHelper = createColumnHelper<PageResponse>()

const PAGE_STATUSES = ['draft', 'published', 'scheduled', 'trash'] as const
const BANNER_TYPES: PageBannerType[] = ['image', 'video', 'html', 'product']

function ProductBannerInput({ label, value, onChange, multiline }: {
  label: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
}) {
  const className = 'w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary'
  return (
    <div>
      <label className="block text-sm font-medium text-card-foreground mb-2">{label}</label>
      {multiline ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={2} className={className} />
      ) : (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className={className} />
      )}
    </div>
  )
}

interface PageBannerHtmlForm {
  background: MultimediaResponse | null
  backgroundMobile: MultimediaResponse | null
  image: MultimediaResponse | null
  imageMobile: MultimediaResponse | null
  title: string
  subtitle: string
  description: string
  buttonText: string
  buttonUrl: string
}

interface PageBannerFormItem {
  key: string
  type: PageBannerType
  alt: string
  title: string
  subtitle: string
  description: string
  link: string
  desktop: MultimediaResponse | null
  mobile: MultimediaResponse | null
  html: PageBannerHtmlForm
  product: Required<PageBannerProduct>
}

type BannerMediaTarget = {
  index: number
  field:
    | 'desktop'
    | 'mobile'
    | 'htmlBackground'
    | 'htmlBackgroundMobile'
    | 'htmlImage'
    | 'htmlImageMobile'
}

const emptyHtmlForm = (): PageBannerHtmlForm => ({
  background: null,
  backgroundMobile: null,
  image: null,
  imageMobile: null,
  title: '',
  subtitle: '',
  description: '',
  buttonText: '',
  buttonUrl: '',
})

const emptyProductForm = (): Required<PageBannerProduct> => ({
  hero: '',
  topText: '',
  leftText: '',
  rightText: '',
  buttonText: '',
  buttonUrl: '',
  colorTheme: '',
})

const createEmptyBanner = (index = 0): PageBannerFormItem => ({
  key: `banner-${Date.now()}-${index}`,
  type: 'image',
  alt: '',
  title: '',
  subtitle: '',
  description: '',
  link: '',
  desktop: null,
  mobile: null,
  html: emptyHtmlForm(),
  product: emptyProductForm(),
})

function bannersFromPage(page: PageResponse): PageBannerFormItem[] {
  return (page.banners ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((banner, index) => ({
      key: banner.id || `banner-${index}`,
      type: banner.type || 'image',
      alt: banner.alt ?? '',
      title: banner.title ?? '',
      subtitle: banner.subtitle ?? '',
      description: banner.description ?? '',
      link: banner.link ?? '',
      desktop: banner.desktop ?? null,
      mobile: banner.mobile ?? null,
      html: {
        background: banner.html?.backgroundImage ?? null,
        backgroundMobile: banner.html?.backgroundImageMobile ?? null,
        image: banner.html?.image ?? null,
        imageMobile: banner.html?.imageMobile ?? null,
        title: banner.html?.title ?? '',
        subtitle: banner.html?.subtitle ?? '',
        description: banner.html?.description ?? '',
        buttonText: banner.html?.buttonText ?? '',
        buttonUrl: banner.html?.buttonUrl ?? '',
      },
      product: { ...emptyProductForm(), ...(banner.product ?? {}) },
    }))
}

function bannersToPayload(banners: PageBannerFormItem[]): CreatePageBannerRequest[] {
  return banners.map((banner, index) => ({
    type: banner.type,
    desktopMediaId: banner.desktop?.id ?? null,
    mobileMediaId: banner.mobile?.id ?? null,
    alt: banner.alt,
    title: banner.title,
    subtitle: banner.subtitle,
    description: banner.description,
    link: banner.link,
    product: banner.type === 'product' ? banner.product : undefined,
    html:
      banner.type === 'html'
        ? {
            backgroundMediaId: banner.html.background?.id ?? null,
            backgroundMobileMediaId: banner.html.backgroundMobile?.id ?? null,
            imageMediaId: banner.html.image?.id ?? null,
            imageMobileMediaId: banner.html.imageMobile?.id ?? null,
            title: banner.html.title,
            subtitle: banner.html.subtitle,
            description: banner.html.description,
            buttonText: banner.html.buttonText,
            buttonUrl: banner.html.buttonUrl,
          }
        : undefined,
    order: index,
  }))
}

function PagesPageContent() {
  const { t } = useTranslation()
  const { selectedSiteId } = useSite()
  const languageCode = useContentLanguage()
  const [page, setPage] = useState(1)
  useEffect(() => {
    setPage(1)
  }, [languageCode])
  const [pageSize, setPageSize] = useState(10)
  const [searchTitle, setSearchTitle] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [selectedPage, setSelectedPage] = useState<PageResponse | null>(null)
  const [isFeaturedImagePickerOpen, setIsFeaturedImagePickerOpen] = useState(false)
  const [isOgImagePickerOpen, setIsOgImagePickerOpen] = useState(false)
  const [bannerMediaTarget, setBannerMediaTarget] = useState<BannerMediaTarget | null>(null)
  const [banners, setBanners] = useState<PageBannerFormItem[]>([])
  const [formData, setFormData] = useState<Partial<CreatePageRequest>>({
    siteId: '',
    languageCode: '',
    title: '',
    slug: '',
    content: '',
    excerpt: '',
    metaTitle: '',
    metaDescription: '',
    metaKeywords: '',
    featuredImageId: '',
    ogTitle: '',
    ogDescription: '',
    ogImageId: '',
    status: 'draft',
  })
  usePrefillLanguage(formData.languageCode, setFormData)

  // Auto-set siteId in form when selectedSiteId changes and form is empty
  useEffect(() => {
    if (selectedSiteId && !formData.siteId) {
      setFormData(prev => ({ ...prev, siteId: selectedSiteId }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSiteId])

  const { data, isLoading, error } = usePages({
    page,
    pageSize,
    title: searchTitle || undefined,
    status: filterStatus || undefined,
    languageCode: languageCode || undefined,
    siteId: selectedSiteId || undefined,
  })

  const { data: sitesData } = useSites({ page: 1, pageSize: 100 })
  const { data: languagesData } = useLanguages()

  const createMutation = useCreatePage({
    onSuccess: () => {
      setIsCreateModalOpen(false)
      resetForm()
    },
  })

  const updateMutation = useUpdatePage({
    onSuccess: () => {
      setIsEditModalOpen(false)
      setSelectedPage(null)
      resetForm()
    },
  })

  const deleteMutation = useDeletePage({
    onSuccess: () => {
      setIsDeleteModalOpen(false)
      setSelectedPage(null)
    },
  })

  const resetForm = () => {
    setFormData({
      siteId: selectedSiteId || '',
      languageCode: '',
      title: '',
      slug: '',
      content: '',
      excerpt: '',
      metaTitle: '',
      metaDescription: '',
      metaKeywords: '',
      featuredImageId: '',
      ogTitle: '',
      ogDescription: '',
      ogImageId: '',
      status: 'draft',
    })
    setBanners([])
  }

  const openEditModal = (page: PageResponse) => {
    setSelectedPage(page)
    setFormData({
      siteId: page.siteId,
      languageCode: page.languageCode,
      title: page.title,
      slug: page.slug,
      content: page.content || '',
      excerpt: page.excerpt || '',
      metaTitle: page.metaTitle || '',
      metaDescription: page.metaDescription || '',
      metaKeywords: page.metaKeywords || '',
      featuredImageId: page.featuredImageId || '',
      ogTitle: page.ogTitle || '',
      ogDescription: page.ogDescription || '',
      ogImageId: page.ogImageId || '',
      status: page.status,
      publishedAt: page.publishedAt || '',
    })
    setBanners(bannersFromPage(page))
    setIsEditModalOpen(true)
  }

  const openDeleteModal = (page: PageResponse) => {
    setSelectedPage(page)
    setIsDeleteModalOpen(true)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<PageResponse, any>[]>(
    () => [
      columnHelper.accessor('title', {
        header: t("Title"),
        cell: (info) => (
          <div>
            <span className="text-sm font-medium text-card-foreground">
              {info.getValue()}
            </span>
            {info.row.original.site && (
              <p className="text-xs text-muted-foreground">
                {info.row.original.site.name}
              </p>
            )}
          </div>
        ),
      }),
      columnHelper.accessor('slug', {
        header: t("Slug"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground font-mono">
            /{info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('languageCode', {
        header: t("Language"),
        cell: (info) => {
          const languageCode = info.getValue()
          const language = info.row.original.language
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
              <span className="font-mono mr-1">{languageCode.toUpperCase()}</span>
              {language && <span className="text-blue-600">• {language.name}</span>}
            </span>
          )
        },
      }),
      columnHelper.accessor('status', {
        header: t("Status"),
        cell: (info) => {
          const status = info.getValue()
          const statusColors: { [key: string]: string } = {
            draft: 'bg-gray-100 text-gray-800',
            published: 'bg-green-100 text-green-800',
            scheduled: 'bg-blue-100 text-blue-800',
            trash: 'bg-red-100 text-red-800',
          }
          return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[status]}`}>
              {status}
            </span>
          )
        },
      }),
      columnHelper.display({
        id: 'banners',
        header: t("Banners"),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.banners?.length ?? 0}
          </span>
        ),
      }),
      columnHelper.accessor('author', {
        header: t("Author"),
        cell: (info) => {
          const author = info.getValue()
          return author ? (
            <span className="text-sm text-muted-foreground">
              {author.firstName} {author.lastName}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">-</span>
          )
        },
      }),
      columnHelper.accessor('updatedAt', {
        header: t("Last Updated"),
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
    await createMutation.mutateAsync({
      siteId: formData.siteId!,
      languageCode: formData.languageCode!,
      title: formData.title!,
      slug: formData.slug!,
      content: formData.content!,
      excerpt: formData.excerpt || undefined,
      metaTitle: formData.metaTitle || undefined,
      metaDescription: formData.metaDescription || undefined,
      metaKeywords: formData.metaKeywords || undefined,
      featuredImageId: formData.featuredImageId || undefined,
      ogTitle: formData.ogTitle || undefined,
      ogDescription: formData.ogDescription || undefined,
      ogImageId: formData.ogImageId || undefined,
      status: formData.status,
      publishedAt: formData.publishedAt || undefined,
      banners: bannersToPayload(banners),
    })
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPage) return

    await updateMutation.mutateAsync({
      id: selectedPage.id,
      data: {
        siteId: formData.siteId,
        languageCode: formData.languageCode,
        title: formData.title,
        slug: formData.slug,
        content: formData.content,
        excerpt: formData.excerpt || undefined,
        metaTitle: formData.metaTitle || undefined,
        metaDescription: formData.metaDescription || undefined,
        metaKeywords: formData.metaKeywords || undefined,
        featuredImageId: formData.featuredImageId || undefined,
        ogTitle: formData.ogTitle || undefined,
        ogDescription: formData.ogDescription || undefined,
        ogImageId: formData.ogImageId || undefined,
        status: formData.status,
        publishedAt: formData.publishedAt || undefined,
        banners: bannersToPayload(banners),
      }
    })
  }

  const handleDelete = async () => {
    if (!selectedPage) return
    await deleteMutation.mutateAsync(selectedPage.id)
  }

  const addBanner = () => {
    setBanners((prev) => [...prev, createEmptyBanner(prev.length)])
  }

  const removeBanner = (index: number) => {
    setBanners((prev) => prev.filter((_, i) => i !== index))
  }

  const moveBanner = (index: number, direction: -1 | 1) => {
    setBanners((prev) => {
      const nextIndex = index + direction
      if (nextIndex < 0 || nextIndex >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(nextIndex, 0, item)
      return next
    })
  }

  const updateBanner = (index: number, patch: Partial<PageBannerFormItem>) => {
    setBanners((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    )
  }

  const updateBannerHtml = (index: number, patch: Partial<PageBannerHtmlForm>) => {
    setBanners((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, html: { ...item.html, ...patch } } : item
      )
    )
  }

  const handleBannerMediaSelect = (media: MultimediaResponse) => {
    if (!bannerMediaTarget) return
    const { index, field } = bannerMediaTarget

    if (field === 'desktop') updateBanner(index, { desktop: media })
    if (field === 'mobile') updateBanner(index, { mobile: media })
    if (field === 'htmlBackground') updateBannerHtml(index, { background: media })
    if (field === 'htmlBackgroundMobile') updateBannerHtml(index, { backgroundMobile: media })
    if (field === 'htmlImage') updateBannerHtml(index, { image: media })
    if (field === 'htmlImageMobile') updateBannerHtml(index, { imageMobile: media })

    setBannerMediaTarget(null)
  }

  return (
    <>
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-lg border border-border p-6">
          {/* Header */}
          <div className="flex items-center justify-end mb-6">
            <button
              onClick={() => {
                resetForm()
                setIsCreateModalOpen(true)
              }}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              <PlusIcon className="w-5 h-5" />
              {t("Create Page")}
            </button>
          </div>

          {/* Filters */}
          <div className="mb-6 flex gap-4 flex-wrap">
            <input
              type="text"
              placeholder={t("Search by title...")}
              value={searchTitle}
              onChange={(e) => {
                setSearchTitle(e.target.value)
                setPage(1)
              }}
              className="flex-1 min-w-48 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value)
                setPage(1)
              }}
              className="px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">{t("All Statuses")}</option>
              {PAGE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">{t("Loading pages...")}</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-500">{t("Failed to load pages")}</p>
            </div>
          ) : !data?.data.length ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">{t("No pages found")}</p>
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

      {/* Create/Edit Modal */}
      {(isCreateModalOpen || isEditModalOpen) && (
        <LargeModal
          title={isCreateModalOpen ? t("Create Page") : t("Edit Page")}
          onClose={() => {
            if (isCreateModalOpen) { setIsCreateModalOpen(false) } else { setIsEditModalOpen(false) }
            setSelectedPage(null)
            resetForm()
          }}
        >
          <form onSubmit={isCreateModalOpen ? handleCreate : handleEdit} className="space-y-6">
            {/* Basic Information */}
            <div>
              <h4 className="text-sm font-semibold text-card-foreground mb-3">{t("Basic Information")}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Site *")}
                  </label>
                  <select
                    value={formData.siteId}
                    onChange={(e) => setFormData({ ...formData, siteId: e.target.value })}
                    required
                    disabled
                    className="w-full px-4 py-2 bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary cursor-not-allowed opacity-75"
                  >
                    <option value="">{t("Select a site")}</option>
                    {sitesData?.data.map((site) => (
                      <option key={site.id} value={site.id}>
                        {site.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("Site is automatically set from the sidebar selector")}
                  </p>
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
                    {languagesData?.data.map((language) => (
                      <option key={language.code} value={language.code}>
                        {languageLabel(language, t)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Status")}
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as typeof PAGE_STATUSES[number] })}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {PAGE_STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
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
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Slug *")}
                  </label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    required
                    maxLength={255}
                    placeholder="page-url-slug"
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Excerpt")}
                  </label>
                  <textarea
                    value={formData.excerpt}
                    onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                    rows={2}
                    maxLength={500}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder={t("Brief summary of the page")}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Content *")}
                  </label>
                  <textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    required
                    rows={8}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                    placeholder={t("Page content (HTML supported)")}
                  />
                </div>
              </div>
            </div>

            {/* Page Banners */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="text-sm font-semibold text-card-foreground">{t("Banners")}</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("Add one or more banners. Choose image, video, or HTML hero for each slide.")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addBanner}
                  className="px-3 py-1 text-sm bg-secondary text-foreground rounded-lg hover:bg-secondary/80 flex items-center gap-1"
                >
                  <PlusIcon className="w-4 h-4" />
                  {t("Add Banner")}
                </button>
              </div>

              {banners.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4 border border-dashed border-border rounded-lg">
                  {t("No banners added")}
                </p>
              ) : (
                <div className="space-y-4">
                  {banners.map((banner, index) => (
                    <PageBannerCard
                      key={banner.key}
                      banner={banner}
                      index={index}
                      total={banners.length}
                      onMove={moveBanner}
                      onRemove={removeBanner}
                      onChange={updateBanner}
                      onChangeHtml={updateBannerHtml}
                      onOpenMediaPicker={setBannerMediaTarget}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Featured Image */}
            <div>
              <h4 className="text-sm font-semibold text-card-foreground mb-3">{t("Featured Image")}</h4>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsFeaturedImagePickerOpen(true)}
                  className="px-4 py-2 bg-background border border-border rounded-lg hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <PhotoIcon className="w-5 h-5 inline mr-2" />
                  {t("Select from Media")}
                </button>
                {formData.featuredImageId && (
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, featuredImageId: '' })}
                    className="px-3 py-2 text-red-600 border border-border rounded-lg hover:bg-red-50"
                    title={t("Clear")}
                  >
                    <XIcon className="w-5 h-5" />
                  </button>
                )}
              </div>
              {formData.featuredImageId && (
                <div className="mt-2 p-2 bg-secondary rounded border border-border">
                  <p className="text-xs text-muted-foreground">
                    {t("Image ID:")} {formData.featuredImageId}
                  </p>
                </div>
              )}
            </div>

            {/* SEO */}
            <div>
              <h4 className="text-sm font-semibold text-card-foreground mb-3">{t("SEO Settings")}</h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Meta Title")}
                  </label>
                  <input
                    type="text"
                    value={formData.metaTitle}
                    onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                    maxLength={255}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Meta Description")}
                  </label>
                  <textarea
                    value={formData.metaDescription}
                    onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Meta Keywords")}
                  </label>
                  <input
                    type="text"
                    value={formData.metaKeywords}
                    onChange={(e) => setFormData({ ...formData, metaKeywords: e.target.value })}
                    maxLength={255}
                    placeholder={t("keyword1, keyword2, keyword3")}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </div>

            {/* Open Graph / Social Media */}
            <div>
              <h4 className="text-sm font-semibold text-card-foreground mb-3">{t("Open Graph / Social Media")}</h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("OG Title")}
                  </label>
                  <input
                    type="text"
                    value={formData.ogTitle}
                    onChange={(e) => setFormData({ ...formData, ogTitle: e.target.value })}
                    maxLength={255}
                    placeholder={t("How the page title appears when shared on social media")}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("Recommended: 60-90 characters")}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("OG Description")}
                  </label>
                  <textarea
                    value={formData.ogDescription}
                    onChange={(e) => setFormData({ ...formData, ogDescription: e.target.value })}
                    rows={3}
                    placeholder={t("Brief description for social media previews")}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("Recommended: 150-200 characters")}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("OG Image")}
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsOgImagePickerOpen(true)}
                      className="px-4 py-2 bg-background border border-border rounded-lg hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <PhotoIcon className="w-5 h-5 inline mr-2" />
                      {t("Select OG Image")}
                    </button>
                    {formData.ogImageId && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, ogImageId: '' })}
                        className="px-3 py-2 text-red-600 border border-border rounded-lg hover:bg-red-50"
                        title={t("Clear")}
                      >
                        <XIcon className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  {formData.ogImageId && (
                    <div className="mt-2 p-2 bg-secondary rounded border border-border">
                      <p className="text-xs text-muted-foreground">
                        {t("Image ID:")} {formData.ogImageId}
                      </p>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("Recommended: 1200x630 pixels (1.91:1 ratio)")}
                  </p>
                </div>
              </div>
            </div>

            <DeployTargets
              type="page"
              itemKey={isEditModalOpen ? selectedPage?.id : undefined}
              onRestored={() => {
                setIsEditModalOpen(false)
                setSelectedPage(null)
                resetForm()
              }}
            />
            <div className="flex gap-3 justify-end pt-4 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  if (isCreateModalOpen) { setIsCreateModalOpen(false) } else { setIsEditModalOpen(false) }
                  setSelectedPage(null)
                  resetForm()
                }}
                className="px-4 py-2 border border-border rounded-lg hover:bg-secondary"
              >
                {t("Cancel")}
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? isCreateModalOpen ? t("Creating...") : t("Updating...")
                  : <SaveLabel type="page" itemKey={isEditModalOpen ? selectedPage?.id : undefined} fallback={isCreateModalOpen ? t("Create") : t("Update")} />}
              </button>
            </div>
          </form>
        </LargeModal>
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && selectedPage && (
        <Modal
          title={t("Delete Page")}
          onClose={() => {
            setIsDeleteModalOpen(false)
            setSelectedPage(null)
          }}
        >
          <div className="space-y-4">
            <p className="text-card-foreground">
              {t("Are you sure you want to delete \"")}<strong>{selectedPage.title}</strong>{t("\"? This action cannot be undone.")}
            </p>
            <DeleteEverywhereNotice type="page" itemKey={selectedPage.id} />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false)
                  setSelectedPage(null)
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

      {/* Media Pickers */}
      <MediaPicker
        isOpen={isFeaturedImagePickerOpen}
        onClose={() => setIsFeaturedImagePickerOpen(false)}
        onSelect={(media, _variant) => setFormData({ ...formData, featuredImageId: media.id })}
        title={t("Select Featured Image")}
      />

      <MediaPicker
        isOpen={isOgImagePickerOpen}
        onClose={() => setIsOgImagePickerOpen(false)}
        onSelect={(media, _variant) => setFormData({ ...formData, ogImageId: media.id })}
        title={t("Select Open Graph Image")}
      />

      <MediaPicker
        isOpen={bannerMediaTarget !== null}
        onClose={() => setBannerMediaTarget(null)}
        onSelect={handleBannerMediaSelect}
        title={
          bannerMediaTarget?.field === 'desktop' || bannerMediaTarget?.field === 'mobile'
            ? banners[bannerMediaTarget.index]?.type === 'video'
              ? t("Select Video")
              : t("Select Image")
            : t("Select Image")
        }
      />
    </>
  )
}

export default function Pages() {
  const { t } = useTranslation()

  return (
    <ModulePage
      title={t("Pages")}
      description={t("Manage your website pages")}
      tabs={[{ key: 'pages', label: t("Pages"), content: <PagesPageContent /> }]}
    />
  )
}

interface PageBannerCardProps {
  banner: PageBannerFormItem
  index: number
  total: number
  onMove: (index: number, direction: -1 | 1) => void
  onRemove: (index: number) => void
  onChange: (index: number, patch: Partial<PageBannerFormItem>) => void
  onChangeHtml: (index: number, patch: Partial<PageBannerHtmlForm>) => void
  onOpenMediaPicker: (target: BannerMediaTarget) => void
}

function MediaField({
  label,
  media,
  onSelect,
  onClear,
  video,
}: {
  label: string
  media: MultimediaResponse | null
  onSelect: () => void
  onClear: () => void
  video?: boolean
}) {
  const { t } = useTranslation()

  return (
    <div>
      <label className="block text-sm font-medium text-card-foreground mb-2">
        {label}
      </label>
      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={onSelect}
          className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80 transition-colors flex items-center gap-2"
        >
          {video ? <VideoIcon className="w-5 h-5" /> : <PhotoIcon className="w-5 h-5" />}
          {t("Select")}
        </button>
        {media && (
          <>
            <div className="relative grid h-12 w-12 overflow-hidden rounded border border-border bg-secondary">
              <MediaPreview media={media} className="w-full h-full object-cover" />
            </div>
            <button
              type="button"
              onClick={onClear}
              className="p-2 text-red-600 hover:text-red-800"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function PageBannerCard({
  banner,
  index,
  total,
  onMove,
  onRemove,
  onChange,
  onChangeHtml,
  onOpenMediaPicker,
}: PageBannerCardProps) {
  const { t } = useTranslation()
  return (
    <div className="border border-border rounded-lg p-4 bg-secondary/30 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-card-foreground">
          {t("Banner")} {index + 1}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(index, -1)}
            disabled={index === 0}
            className="p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
            title={t("Move up")}
          >
            <ChevronUpIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMove(index, 1)}
            disabled={index === total - 1}
            className="p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
            title={t("Move down")}
          >
            <ChevronDownIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="p-1.5 text-red-600 hover:text-red-800"
            title={t("Remove")}
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-card-foreground mb-2">
          {t("Type *")}
        </label>
        <select
          value={banner.type}
          onChange={(e) => onChange(index, { type: e.target.value as PageBannerType })}
          className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {BANNER_TYPES.map((type) => (
            <option key={type} value={type}>
              {type === 'html' ? t("HTML (hero)") : type === 'video' ? t("Video") : type === 'product' ? t("Product") : t("Image")}
            </option>
          ))}
        </select>
      </div>

      {banner.type === 'product' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <ProductBannerInput label={t("Big title")} value={banner.product.hero} onChange={(value) => onChange(index, { product: { ...banner.product, hero: value } })} />
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">{t("Color theme")}</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  aria-label={t("Color theme")}
                  value={/^#[0-9a-f]{6}$/i.test(banner.product.colorTheme) ? banner.product.colorTheme : '#230405'}
                  onChange={(e) => onChange(index, { product: { ...banner.product, colorTheme: e.target.value } })}
                  className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-border bg-background p-1"
                />
                <input
                  type="text"
                  value={banner.product.colorTheme}
                  placeholder="#230405"
                  onChange={(e) => onChange(index, { product: { ...banner.product, colorTheme: e.target.value } })}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <ProductBannerInput label={t("Top text")} value={banner.product.topText} multiline onChange={(value) => onChange(index, { product: { ...banner.product, topText: value } })} />
            <ProductBannerInput label={t("Left text")} value={banner.product.leftText} multiline onChange={(value) => onChange(index, { product: { ...banner.product, leftText: value } })} />
            <ProductBannerInput label={t("Right text")} value={banner.product.rightText} multiline onChange={(value) => onChange(index, { product: { ...banner.product, rightText: value } })} />
            <ProductBannerInput label={t("Image alt text")} value={banner.alt} onChange={(value) => onChange(index, { alt: value })} />
            <ProductBannerInput label={t("Button text")} value={banner.product.buttonText} onChange={(value) => onChange(index, { product: { ...banner.product, buttonText: value } })} />
            <ProductBannerInput label={t("Button link")} value={banner.product.buttonUrl} onChange={(value) => onChange(index, { product: { ...banner.product, buttonUrl: value } })} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <MediaField
              label={t("Desktop media")}
              media={banner.desktop}
              onSelect={() => onOpenMediaPicker({ index, field: 'desktop' })}
              onClear={() => onChange(index, { desktop: null })}
            />
            <MediaField
              label={t("Mobile media")}
              media={banner.mobile}
              onSelect={() => onOpenMediaPicker({ index, field: 'mobile' })}
              onClear={() => onChange(index, { mobile: null })}
            />
          </div>
        </>
      )}

      {(banner.type === 'image' || banner.type === 'video') && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Title")}
              </label>
              <input
                type="text"
                value={banner.title}
                onChange={(e) => onChange(index, { title: e.target.value })}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder={t("Banner title")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Subtitle")}
              </label>
              <input
                type="text"
                value={banner.subtitle}
                onChange={(e) => onChange(index, { subtitle: e.target.value })}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder={t("Banner subtitle")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Alt")}
              </label>
              <input
                type="text"
                value={banner.alt}
                onChange={(e) => onChange(index, { alt: e.target.value })}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder={t("Alt text")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Link")}
              </label>
              <input
                type="text"
                value={banner.link}
                onChange={(e) => onChange(index, { link: e.target.value })}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="https://..."
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-card-foreground mb-2">
              {t("Description")}
            </label>
            <textarea
              value={banner.description}
              onChange={(e) => onChange(index, { description: e.target.value })}
              rows={2}
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder={t("Optional description")}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <MediaField
              label={banner.type === 'video' ? t("Desktop media") : t("Desktop media")}
              media={banner.desktop}
              video={banner.type === 'video'}
              onSelect={() => onOpenMediaPicker({ index, field: 'desktop' })}
              onClear={() => onChange(index, { desktop: null })}
            />
            <MediaField
              label={banner.type === 'video' ? t("Mobile media") : t("Mobile media")}
              media={banner.mobile}
              video={banner.type === 'video'}
              onSelect={() => onOpenMediaPicker({ index, field: 'mobile' })}
              onClear={() => onChange(index, { mobile: null })}
            />
          </div>
        </>
      )}

      {banner.type === 'html' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Title")}
              </label>
              <input
                type="text"
                value={banner.html.title}
                onChange={(e) => onChangeHtml(index, { title: e.target.value })}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder={t("Hero title")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Subtitle")}
              </label>
              <input
                type="text"
                value={banner.html.subtitle}
                onChange={(e) => onChangeHtml(index, { subtitle: e.target.value })}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder={t("Hero subtitle")}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-card-foreground mb-2">
              {t("Description")}
            </label>
            <textarea
              value={banner.html.description}
              onChange={(e) => onChangeHtml(index, { description: e.target.value })}
              rows={2}
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder={t("Hero description")}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Button text")}
              </label>
              <input
                type="text"
                value={banner.html.buttonText}
                onChange={(e) => onChangeHtml(index, { buttonText: e.target.value })}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder={t("Ver más")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t("Button URL")}
              </label>
              <input
                type="text"
                value={banner.html.buttonUrl}
                onChange={(e) => onChangeHtml(index, { buttonUrl: e.target.value })}
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="/recetas"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <MediaField
              label={t("Background (desktop)")}
              media={banner.html.background}
              onSelect={() => onOpenMediaPicker({ index, field: 'htmlBackground' })}
              onClear={() => onChangeHtml(index, { background: null })}
            />
            <MediaField
              label={t("Background (mobile)")}
              media={banner.html.backgroundMobile}
              onSelect={() => onOpenMediaPicker({ index, field: 'htmlBackgroundMobile' })}
              onClear={() => onChangeHtml(index, { backgroundMobile: null })}
            />
            <MediaField
              label={t("Overlay image (desktop)")}
              media={banner.html.image}
              onSelect={() => onOpenMediaPicker({ index, field: 'htmlImage' })}
              onClear={() => onChangeHtml(index, { image: null })}
            />
            <MediaField
              label={t("Overlay image (mobile)")}
              media={banner.html.imageMobile}
              onSelect={() => onOpenMediaPicker({ index, field: 'htmlImageMobile' })}
              onClear={() => onChangeHtml(index, { imageMobile: null })}
            />
          </div>
        </>
      )}
    </div>
  )
}

// Large Modal Component (for complex forms)
function LargeModal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card rounded-lg shadow-xl max-w-4xl w-full border border-border my-8">
        <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
          <h3 className="text-lg font-semibold text-card-foreground">{title}</h3>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  )
}

// Modal Component
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-lg shadow-xl max-w-md w-full border border-border">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h3 className="text-lg font-semibold text-card-foreground">{title}</h3>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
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

function VideoIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}

function ChevronUpIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
    </svg>
  )
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}
