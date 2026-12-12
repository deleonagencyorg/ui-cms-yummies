import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { DeployTargets, SaveLabel } from '@/components/content-deploy'
import { useSite } from '@/contexts/SiteContext'
import Layout from '@/components/Layout'
import HomeSectionsField from '@/components/HomeSectionsField'
import { SITE_MODULES } from '@/constants/siteModules'
import { SITE_TEMPLATE_OPTIONS, type SiteTemplateKey } from '@/constants/siteTemplates'
import Pagination from '@/components/Pagination'
import MediaPicker, { type MediaUrlVariant } from '@/components/MediaPicker'
import type { MultimediaResponse } from '@/actions/multimedia'
import { useTranslation } from 'react-i18next'
import { useSites } from '@/queries/sites'
import { useCreateSite, useUpdateSite, useDeleteSite } from '@/mutations/sites'
import type { SiteResponse, CreateSiteRequest } from '@/actions/sites'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from '@tanstack/react-table'

const columnHelper = createColumnHelper<SiteResponse>()

const SITE_STATUSES = ['active', 'inactive', 'maintenance'] as const

export default function Sites() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { setSelectedSiteId } = useSite()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [searchName, setSearchName] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [selectedSite, setSelectedSite] = useState<SiteResponse | null>(null)
  const [isFaviconPickerOpen, setIsFaviconPickerOpen] = useState(false)
  const [isLogoPickerOpen, setIsLogoPickerOpen] = useState(false)
  const [formData, setFormData] = useState<Partial<CreateSiteRequest>>({
    name: '',
    domain: '',
    slug: '',
    defaultLanguageCode: 'en',
    status: 'active',
    sitemapEnabled: true,
    enabledModules: [...SITE_MODULES],
    template: 'standard',
    homeSections: [],
  })

  const { data, isLoading, error } = useSites({
    page,
    pageSize,
    name: searchName || undefined,
    status: filterStatus || undefined,
  })

  const createMutation = useCreateSite({
    onSuccess: () => {
      setIsCreateModalOpen(false)
      resetForm()
    },
  })

  const updateMutation = useUpdateSite({
    onSuccess: () => {
      setIsEditModalOpen(false)
      setSelectedSite(null)
      resetForm()
    },
  })

  const deleteMutation = useDeleteSite({
    onSuccess: () => {
      setIsDeleteModalOpen(false)
      setSelectedSite(null)
    },
  })

  const getMediaUrl = (media: MultimediaResponse, variant: MediaUrlVariant): string => {
    switch (variant) {
      case 'thumbnail': return media.thumbnailUrl || media.originalUrl
      case 'seo': return media.seoUrl || media.originalUrl
      default: return media.originalUrl
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      domain: '',
      slug: '',
      defaultLanguageCode: 'en',
      status: 'active',
      sitemapEnabled: true,
      enabledModules: [...SITE_MODULES],
      template: 'standard',
      homeSections: [],
    })
  }

  const openEditModal = (site: SiteResponse) => {
    setSelectedSite(site)
    setFormData({
      name: site.name,
      domain: site.domain,
      slug: site.slug,
      defaultLanguageCode: site.defaultLanguageCode,
      status: site.status,
      defaultMetaTitle: site.defaultMetaTitle || '',
      defaultMetaDescription: site.defaultMetaDescription || '',
      faviconUrl: site.faviconUrl || '',
      logoUrl: site.logoUrl || '',
      googleAnalyticsId: site.googleAnalyticsId || '',
      googleTagManagerId: site.googleTagManagerId || '',
      facebookPixelId: site.facebookPixelId || '',
      robotsTxt: site.robotsTxt || '',
      sitemapEnabled: site.sitemapEnabled,
      enabledModules: [...SITE_MODULES],
      template: site.template ?? 'standard',
      homeSections: site.homeSections ?? [],
    })
    setIsEditModalOpen(true)
  }

  const openDeleteModal = (site: SiteResponse) => {
    setSelectedSite(site)
    setIsDeleteModalOpen(true)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<SiteResponse, any>[]>(
    () => [
      columnHelper.accessor('name', {
        header: t("Name"),
        cell: (info) => (
          <span className="text-sm font-medium text-card-foreground">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('domain', {
        header: t("Production domain"),
        cell: (info) => (
          <a
            href={`https://${info.getValue()}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary hover:underline"
          >
            {info.getValue()}
          </a>
        ),
      }),
      columnHelper.accessor('slug', {
        header: t("Slug"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: t("Status"),
        cell: (info) => {
          const status = info.getValue()
          const statusColors: Record<string, string> = {
            active: 'bg-green-100 text-green-800',
            inactive: 'bg-gray-100 text-gray-800',
            maintenance: 'bg-yellow-100 text-yellow-800',
          }
          return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[status]}`}>
              {status}
            </span>
          )
        },
      }),
      columnHelper.accessor('sitemapEnabled', {
        header: t("Sitemap"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {info.getValue() ? t("Enabled") : t("Disabled")}
          </span>
        ),
      }),
      columnHelper.accessor('template', {
        header: t("Site template"),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {t(SITE_TEMPLATE_OPTIONS.find((option) => option.key === info.getValue())?.label ?? 'Standard (no special design)')}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="text-right block">{t("Actions")}</span>,
        cell: ({ row }) => (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => {
                setSelectedSiteId(row.original.id)
                navigate('/deployments')
              }}
              className="text-primary hover:text-primary/80"
              title={t("Deployments")}
            >
              <DeployIcon className="w-5 h-5" />
            </button>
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
    [t, navigate, setSelectedSiteId]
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
      name: formData.name!,
      domain: formData.domain!,
      slug: formData.slug!,
      defaultLanguageCode: formData.defaultLanguageCode,
      status: formData.status,
      defaultMetaTitle: formData.defaultMetaTitle || undefined,
      defaultMetaDescription: formData.defaultMetaDescription || undefined,
      faviconUrl: formData.faviconUrl || undefined,
      logoUrl: formData.logoUrl || undefined,
      googleAnalyticsId: formData.googleAnalyticsId || undefined,
      googleTagManagerId: formData.googleTagManagerId || undefined,
      facebookPixelId: formData.facebookPixelId || undefined,
      robotsTxt: formData.robotsTxt || undefined,
      sitemapEnabled: formData.sitemapEnabled,
      enabledModules: [...SITE_MODULES],
      template: formData.template ?? 'standard',
      homeSections: formData.homeSections ?? [],
    })
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSite) return

    await updateMutation.mutateAsync({
      id: selectedSite.id,
      data: {
        name: formData.name,
        domain: formData.domain,
        slug: formData.slug,
        defaultLanguageCode: formData.defaultLanguageCode,
        status: formData.status,
        defaultMetaTitle: formData.defaultMetaTitle || undefined,
        defaultMetaDescription: formData.defaultMetaDescription || undefined,
        faviconUrl: formData.faviconUrl || undefined,
        logoUrl: formData.logoUrl || undefined,
        googleAnalyticsId: formData.googleAnalyticsId || undefined,
        googleTagManagerId: formData.googleTagManagerId || undefined,
        facebookPixelId: formData.facebookPixelId || undefined,
        robotsTxt: formData.robotsTxt || undefined,
        sitemapEnabled: formData.sitemapEnabled,
        enabledModules: [...SITE_MODULES],
        template: formData.template ?? 'standard',
        homeSections: formData.homeSections ?? [],
      }
    })
  }

  const handleDelete = async () => {
    if (!selectedSite) return
    await deleteMutation.mutateAsync(selectedSite.id)
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-lg border border-border p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-card-foreground">{t("Sites")}</h2>
              <p className="text-muted-foreground mt-1">{t("Manage your websites")}</p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              <PlusIcon className="w-5 h-5" />
              {t("Create Site")}
            </button>
          </div>

          {/* Filters */}
          <div className="mb-6 flex gap-4 flex-wrap">
            <input
              type="text"
              placeholder={t("Search by name...")}
              value={searchName}
              onChange={(e) => {
                setSearchName(e.target.value)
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
              {SITE_STATUSES.map((status) => (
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
              <p className="mt-4 text-muted-foreground">{t("Loading sites...")}</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-500">{t("Failed to load sites")}</p>
            </div>
          ) : !data?.data.length ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">{t("No sites found")}</p>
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
          title={isCreateModalOpen ? t("Create Site") : t("Edit Site")}
          onClose={() => {
            if (isCreateModalOpen) { setIsCreateModalOpen(false) } else { setIsEditModalOpen(false) }
            setSelectedSite(null)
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
                    {t("Name *")}
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    maxLength={255}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Production domain *")}
                  </label>
                  <input
                    type="text"
                    value={formData.domain}
                    onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                    required
                    maxLength={255}
                    placeholder="example.com"
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("The canonical public domain. Staging and other environments are managed in Deployments.")}
                  </p>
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
                    maxLength={100}
                    placeholder="example-site"
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Default Language Code")}
                  </label>
                  <select
                    value={formData.defaultLanguageCode}
                    onChange={(e) => setFormData({ ...formData, defaultLanguageCode: e.target.value })}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="en">{t("English (en)")}</option>
                    <option value="es">{t("Spanish (es)")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Status")}
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as typeof SITE_STATUSES[number] })}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {SITE_STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Site template")}
                  </label>
                  <select
                    value={formData.template ?? 'standard'}
                    onChange={(e) => setFormData({ ...formData, template: e.target.value as SiteTemplateKey })}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {SITE_TEMPLATE_OPTIONS.map((option) => (
                      <option key={option.key} value={option.key}>{t(option.label)}</option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("Choose the design this website uses. It decides which fields and sections the CMS shows for it. The slug can be anything you want.")}
                  </p>
                </div>
                <div className="flex items-center">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.sitemapEnabled}
                      onChange={(e) => setFormData({ ...formData, sitemapEnabled: e.target.checked })}
                      className="w-4 h-4 text-primary border-border rounded focus:ring-2 focus:ring-primary"
                    />
                    <span className="text-sm font-medium text-card-foreground">{t("Enable Sitemap")}</span>
                  </label>
                </div>
              </div>
            </div>

            <HomeSectionsField
              value={formData.homeSections ?? []}
              onChange={(homeSections) => setFormData({ ...formData, homeSections })}
            />

            {/* SEO */}
            <div>
              <h4 className="text-sm font-semibold text-card-foreground mb-3">{t("SEO Settings")}</h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Default Meta Title")}
                  </label>
                  <input
                    type="text"
                    value={formData.defaultMetaTitle}
                    onChange={(e) => setFormData({ ...formData, defaultMetaTitle: e.target.value })}
                    maxLength={255}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Default Meta Description")}
                  </label>
                  <textarea
                    value={formData.defaultMetaDescription}
                    onChange={(e) => setFormData({ ...formData, defaultMetaDescription: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Robots.txt")}
                  </label>
                  <textarea
                    value={formData.robotsTxt}
                    onChange={(e) => setFormData({ ...formData, robotsTxt: e.target.value })}
                    rows={4}
                    placeholder="User-agent: *&#10;Disallow:"
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Assets */}
            <div>
              <h4 className="text-sm font-semibold text-card-foreground mb-3">{t("Assets")}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Favicon")}
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFaviconPickerOpen(true)}
                      className="px-4 py-2 bg-background border border-border rounded-lg hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <PhotoIcon className="w-5 h-5 inline mr-2" />
                      {t("Select from Media")}
                    </button>
                    {formData.faviconUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, faviconUrl: '' })}
                        className="px-3 py-2 text-red-600 border border-border rounded-lg hover:bg-red-50"
                        title={t("Clear")}
                      >
                        <XIcon className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  {formData.faviconUrl && (
                    <div className="mt-2 p-2 bg-secondary rounded border border-border">
                      <div className="flex items-center gap-2">
                        <img
                          src={formData.faviconUrl}
                          alt={t("Favicon preview")}
                          className="w-8 h-8 object-contain"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                        <p className="text-xs text-muted-foreground break-all">{formData.faviconUrl}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Logo")}
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsLogoPickerOpen(true)}
                      className="px-4 py-2 bg-background border border-border rounded-lg hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <PhotoIcon className="w-5 h-5 inline mr-2" />
                      {t("Select from Media")}
                    </button>
                    {formData.logoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, logoUrl: '' })}
                        className="px-3 py-2 text-red-600 border border-border rounded-lg hover:bg-red-50"
                        title={t("Clear")}
                      >
                        <XIcon className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  {formData.logoUrl && (
                    <div className="mt-2 p-2 bg-secondary rounded border border-border">
                      <div className="flex items-center gap-2">
                        <img
                          src={formData.logoUrl}
                          alt={t("Logo preview")}
                          className="w-16 h-16 object-contain"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                        <p className="text-xs text-muted-foreground break-all">{formData.logoUrl}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Analytics & Tracking */}
            <div>
              <h4 className="text-sm font-semibold text-card-foreground mb-3">{t("Analytics & Tracking")}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Google Analytics ID")}
                  </label>
                  <input
                    type="text"
                    value={formData.googleAnalyticsId}
                    onChange={(e) => setFormData({ ...formData, googleAnalyticsId: e.target.value })}
                    maxLength={50}
                    placeholder={t("G-XXXXXXXXXX")}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Google Tag Manager ID")}
                  </label>
                  <input
                    type="text"
                    value={formData.googleTagManagerId}
                    onChange={(e) => setFormData({ ...formData, googleTagManagerId: e.target.value })}
                    maxLength={50}
                    placeholder={t("GTM-XXXXXXX")}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    {t("Facebook Pixel ID")}
                  </label>
                  <input
                    type="text"
                    value={formData.facebookPixelId}
                    onChange={(e) => setFormData({ ...formData, facebookPixelId: e.target.value })}
                    maxLength={50}
                    placeholder="123456789012345"
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </div>

            {isEditModalOpen && selectedSite && (
              <DeployTargets
                type="site_settings"
                siteId={selectedSite.id}
                itemKey={selectedSite.id}
                onRestored={() => {
                  setIsEditModalOpen(false)
                  setSelectedSite(null)
                  resetForm()
                }}
              />
            )}
            <div className="flex gap-3 justify-end pt-4 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  if (isCreateModalOpen) { setIsCreateModalOpen(false) } else { setIsEditModalOpen(false) }
                  setSelectedSite(null)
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
                  : isCreateModalOpen ? t("Create") : <SaveLabel type="site_settings" itemKey={selectedSite?.id} fallback={t("Update")} />}
              </button>
            </div>
          </form>
        </LargeModal>
      )}

      {/* Delete Modal */}
      {isDeleteModalOpen && selectedSite && (
        <Modal
          title={t("Delete Site")}
          onClose={() => {
            setIsDeleteModalOpen(false)
            setSelectedSite(null)
          }}
        >
          <div className="space-y-4">
            <p className="text-card-foreground">
              {t("Are you sure you want to delete \"")}<strong>{selectedSite.name}</strong>{t("\"? This action cannot be undone.")}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false)
                  setSelectedSite(null)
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
        isOpen={isFaviconPickerOpen}
        onClose={() => setIsFaviconPickerOpen(false)}
        onSelect={(media, variant) => setFormData({ ...formData, faviconUrl: getMediaUrl(media, variant) })}
        currentUrl={formData.faviconUrl}
        title={t("Select Favicon")}
      />

      <MediaPicker
        isOpen={isLogoPickerOpen}
        onClose={() => setIsLogoPickerOpen(false)}
        onSelect={(media, variant) => setFormData({ ...formData, logoUrl: getMediaUrl(media, variant) })}
        currentUrl={formData.logoUrl}
        title={t("Select Logo")}
      />
    </Layout>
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

function DeployIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z" />
    </svg>
  )
}
