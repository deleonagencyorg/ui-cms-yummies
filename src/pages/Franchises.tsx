import { useTranslation } from 'react-i18next'
import { DeleteEverywhereNotice, DeployTargets, SaveLabel } from '@/components/content-deploy'
import { languageLabel, usePrefillLanguage } from '@/lib/contentLanguage'
import { useState, useMemo, useEffect } from 'react'
import Layout from '@/components/Layout'
import Pagination from '@/components/Pagination'
import Modal from '@/components/Modal'
import TextField from '@/components/TextField'
import RepeaterField from '@/components/RepeaterField'
import MediaPicker from '@/components/MediaPicker'
import { useSite } from '@/contexts/SiteContext'
import type { MultimediaResponse } from '@/actions/multimedia'
import type {
  FranchiseConfig,
  CreateFranchiseConfigRequest,
  UpdateFranchiseConfigRequest,
  FranchiseCta,
  FranchiseHero,
  FranchiseWhyInvest,
  FranchiseCtaDownload,
  FranchiseGallery,
  FranchiseSteps,
  FranchiseWhatsapp,
  FranchiseContact,
  FranchiseSeo,
} from '@/actions/franchises'
import { useFranchisesList } from '@/queries/franchises'
import { useLanguages } from '@/queries/languages'
import { useSites } from '@/queries/sites'
import {
  useCreateFranchise,
  useUpdateFranchise,
  useDeleteFranchise,
} from '@/mutations/franchises'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from '@tanstack/react-table'

const columnHelper = createColumnHelper<FranchiseConfig>()

interface NavItemForm {
  key: string
  label: string
  href: string
}

interface WhyInvestSlideForm {
  key: string
  image: string
  alt: string
}

interface GalleryImageForm {
  key: string
  src: string
  alt: string
}

interface StepForm {
  key: string
  icon: string
  title: string
  description: string
}

interface FranchiseFormData {
  siteId: string
  languageCode: string
  navigation: NavItemForm[]
  hero: FranchiseHero
  whyInvest: {
    title: string
    cta: FranchiseCta
    slides: WhyInvestSlideForm[]
  }
  ctaDownload: FranchiseCtaDownload
  gallery: {
    title: string
    centerIcon: string
    images: GalleryImageForm[]
    cta: FranchiseCta
  }
  steps: {
    items: StepForm[]
  }
  whatsapp: FranchiseWhatsapp
  contact: FranchiseContact
  seo: FranchiseSeo
}

const emptyCta = (): FranchiseCta => ({ text: '', href: '' })

const emptyHero = (): FranchiseHero => ({
  title: { line1: '', line2: '', line3: '', line4: '' },
  description: '',
  subtextBefore: '',
  subtextHighlight: '',
  subtextAfter: '',
  cta: emptyCta(),
  logo: '',
  image: '',
  palmLeft: '',
  palmRight: '',
})

const emptyWhyInvest = (): FranchiseFormData['whyInvest'] => ({
  title: '',
  cta: emptyCta(),
  slides: [],
})

const emptyCtaDownload = (): FranchiseCtaDownload => ({
  title: '',
  text: '',
  button: emptyCta(),
})

const emptyGallery = (): FranchiseFormData['gallery'] => ({
  title: '',
  centerIcon: '',
  images: [],
  cta: emptyCta(),
})

const emptySteps = (): FranchiseFormData['steps'] => ({ items: [] })

const emptyWhatsapp = (): FranchiseWhatsapp => ({
  phone: '',
  message: '',
  label: '',
})

const emptyContact = (): FranchiseContact => ({
  title: '',
  subtitle: '',
  buttonText: '',
  disclaimer: '',
  successModal: {
    badge: '',
    title: '',
    message: '',
    buttonText: '',
  },
})

const emptySeo = (): FranchiseSeo => ({
  siteName: '',
  title: '',
  description: '',
  keywords: '',
  ogImage: '',
  ogImageAlt: '',
  locale: '',
  themeColor: '',
  favicon: '',
  organizationName: '',
  organizationUrl: '',
  author: '',
})

const createInitialFormData = (siteId = ''): FranchiseFormData => ({
  siteId,
  languageCode: '',
  navigation: [],
  hero: emptyHero(),
  whyInvest: emptyWhyInvest(),
  ctaDownload: emptyCtaDownload(),
  gallery: emptyGallery(),
  steps: emptySteps(),
  whatsapp: emptyWhatsapp(),
  contact: emptyContact(),
  seo: emptySeo(),
})

function mediaUrl(media: MultimediaResponse): string {
  return media.originalUrl || media.thumbnailUrl || ''
}

function configToFormData(config: FranchiseConfig): FranchiseFormData {
  return {
    siteId: config.siteId ?? '',
    languageCode: config.languageCode ?? '',
    navigation: (config.navigation ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((item, index) => ({
        key: `nav-${index}-${item.label}`,
        label: item.label ?? '',
        href: item.href ?? '',
      })),
    hero: {
      title: {
        line1: config.hero?.title?.line1 ?? '',
        line2: config.hero?.title?.line2 ?? '',
        line3: config.hero?.title?.line3 ?? '',
        line4: config.hero?.title?.line4 ?? '',
      },
      description: config.hero?.description ?? '',
      subtextBefore: config.hero?.subtextBefore ?? '',
      subtextHighlight: config.hero?.subtextHighlight ?? '',
      subtextAfter: config.hero?.subtextAfter ?? '',
      cta: {
        text: config.hero?.cta?.text ?? '',
        href: config.hero?.cta?.href ?? '',
      },
      logo: config.hero?.logo ?? '',
      image: config.hero?.image ?? '',
      palmLeft: config.hero?.palmLeft ?? '',
      palmRight: config.hero?.palmRight ?? '',
    },
    whyInvest: {
      title: config.whyInvest?.title ?? '',
      cta: {
        text: config.whyInvest?.cta?.text ?? '',
        href: config.whyInvest?.cta?.href ?? '',
      },
      slides: (config.whyInvest?.slides ?? [])
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((item, index) => ({
          key: `slide-${index}`,
          image: item.image ?? '',
          alt: item.alt ?? '',
        })),
    },
    ctaDownload: {
      title: config.ctaDownload?.title ?? '',
      text: config.ctaDownload?.text ?? '',
      button: {
        text: config.ctaDownload?.button?.text ?? '',
        href: config.ctaDownload?.button?.href ?? '',
      },
    },
    gallery: {
      title: config.gallery?.title ?? '',
      centerIcon: config.gallery?.centerIcon ?? '',
      images: (config.gallery?.images ?? [])
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((item, index) => ({
          key: `gallery-${index}`,
          src: item.src ?? '',
          alt: item.alt ?? '',
        })),
      cta: {
        text: config.gallery?.cta?.text ?? '',
        href: config.gallery?.cta?.href ?? '',
      },
    },
    steps: {
      items: (config.steps?.items ?? [])
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((item, index) => ({
          key: `step-${index}`,
          icon: item.icon ?? '',
          title: item.title ?? '',
          description: item.description ?? '',
        })),
    },
    whatsapp: {
      phone: config.whatsapp?.phone ?? '',
      message: config.whatsapp?.message ?? '',
      label: config.whatsapp?.label ?? '',
    },
    contact: {
      title: config.contact?.title ?? '',
      subtitle: config.contact?.subtitle ?? '',
      buttonText: config.contact?.buttonText ?? '',
      disclaimer: config.contact?.disclaimer ?? '',
      successModal: {
        badge: config.contact?.successModal?.badge ?? '',
        title: config.contact?.successModal?.title ?? '',
        message: config.contact?.successModal?.message ?? '',
        buttonText: config.contact?.successModal?.buttonText ?? '',
      },
    },
    seo: {
      siteName: config.seo?.siteName ?? '',
      title: config.seo?.title ?? '',
      description: config.seo?.description ?? '',
      keywords: config.seo?.keywords ?? '',
      ogImage: config.seo?.ogImage ?? '',
      ogImageAlt: config.seo?.ogImageAlt ?? '',
      locale: config.seo?.locale ?? '',
      themeColor: config.seo?.themeColor ?? '',
      favicon: config.seo?.favicon ?? '',
      organizationName: config.seo?.organizationName ?? '',
      organizationUrl: config.seo?.organizationUrl ?? '',
      author: config.seo?.author ?? '',
    },
  }
}

function formDataToPayload(
  formData: FranchiseFormData
): CreateFranchiseConfigRequest & UpdateFranchiseConfigRequest {
  return {
    siteId: formData.siteId,
    languageCode: formData.languageCode,
    navigation: formData.navigation.map((item, index) => ({
      label: item.label,
      href: item.href,
      order: index,
    })),
    hero: formData.hero,
    whyInvest: {
      title: formData.whyInvest.title,
      cta: formData.whyInvest.cta,
      slides: formData.whyInvest.slides.map((item, index) => ({
        image: item.image,
        alt: item.alt,
        order: index,
      })),
    } satisfies FranchiseWhyInvest,
    ctaDownload: formData.ctaDownload,
    gallery: {
      title: formData.gallery.title,
      centerIcon: formData.gallery.centerIcon,
      images: formData.gallery.images.map((item, index) => ({
        src: item.src,
        alt: item.alt,
        order: index,
      })),
      cta: formData.gallery.cta,
    } satisfies FranchiseGallery,
    steps: {
      items: formData.steps.items.map((item, index) => ({
        icon: item.icon,
        title: item.title,
        description: item.description,
        order: index,
      })),
    } satisfies FranchiseSteps,
    whatsapp: formData.whatsapp,
    contact: formData.contact,
    seo: formData.seo,
  }
}

type MediaPickerTarget =
  | { kind: 'heroLogo' }
  | { kind: 'heroImage' }
  | { kind: 'heroPalmLeft' }
  | { kind: 'heroPalmRight' }
  | { kind: 'whyInvestSlide'; index: number }
  | { kind: 'galleryCenterIcon' }
  | { kind: 'galleryImage'; index: number }
  | { kind: 'stepIcon'; index: number }
  | { kind: 'seoOgImage' }
  | { kind: 'seoFavicon' }

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const next = index + direction
  if (next < 0 || next >= items.length) return items
  const copy = [...items]
  const [moved] = copy.splice(index, 1)
  copy.splice(next, 0, moved)
  return copy
}

export default function Franchises() {
  const { t } = useTranslation()
  const { selectedSiteId } = useSite()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [filterLanguage, setFilterLanguage] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<FranchiseConfig | null>(null)
  const [formData, setFormData] = useState<FranchiseFormData>(createInitialFormData())
  usePrefillLanguage(formData.languageCode, setFormData)
  const [mediaPickerTarget, setMediaPickerTarget] = useState<MediaPickerTarget | null>(null)

  useEffect(() => {
    if (selectedSiteId && !formData.siteId) {
      setFormData((prev) => ({ ...prev, siteId: selectedSiteId }))
    }
  }, [selectedSiteId, formData.siteId])

  const { data, isLoading, error } = useFranchisesList({
    page,
    pageSize,
    languageCode: filterLanguage || undefined,
    siteId: selectedSiteId || undefined,
  })
  const { data: languagesData } = useLanguages({ page: 1, pageSize: 100, isActive: true })
  const { data: sitesData } = useSites({ page: 1, pageSize: 100 })
  const createMutation = useCreateFranchise()
  const updateMutation = useUpdateFranchise()
  const deleteMutation = useDeleteFranchise()

  const openEditModal = (item: FranchiseConfig) => {
    setSelectedItem(item)
    setFormData(configToFormData(item))
    setIsEditModalOpen(true)
  }

  const openDeleteModal = (item: FranchiseConfig) => {
    setSelectedItem(item)
    setIsDeleteModalOpen(true)
  }

  const handleMediaSelect = (media: MultimediaResponse) => {
    if (!mediaPickerTarget) return
    const url = mediaUrl(media)

    setFormData((prev) => {
      switch (mediaPickerTarget.kind) {
        case 'heroLogo':
          return { ...prev, hero: { ...prev.hero, logo: url } }
        case 'heroImage':
          return { ...prev, hero: { ...prev.hero, image: url } }
        case 'heroPalmLeft':
          return { ...prev, hero: { ...prev.hero, palmLeft: url } }
        case 'heroPalmRight':
          return { ...prev, hero: { ...prev.hero, palmRight: url } }
        case 'whyInvestSlide':
          return {
            ...prev,
            whyInvest: {
              ...prev.whyInvest,
              slides: prev.whyInvest.slides.map((item, i) =>
                i === mediaPickerTarget.index ? { ...item, image: url } : item
              ),
            },
          }
        case 'galleryCenterIcon':
          return { ...prev, gallery: { ...prev.gallery, centerIcon: url } }
        case 'galleryImage':
          return {
            ...prev,
            gallery: {
              ...prev.gallery,
              images: prev.gallery.images.map((item, i) =>
                i === mediaPickerTarget.index ? { ...item, src: url } : item
              ),
            },
          }
        case 'stepIcon':
          return {
            ...prev,
            steps: {
              ...prev.steps,
              items: prev.steps.items.map((item, i) =>
                i === mediaPickerTarget.index ? { ...item, icon: url } : item
              ),
            },
          }
        case 'seoOgImage':
          return { ...prev, seo: { ...prev.seo, ogImage: url } }
        case 'seoFavicon':
          return { ...prev, seo: { ...prev.seo, favicon: url } }
        default: {
          const _exhaustive: never = mediaPickerTarget
          void _exhaustive
          return prev
        }
      }
    })

    setMediaPickerTarget(null)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.siteId) return
    try {
      await createMutation.mutateAsync(formDataToPayload(formData))
      setIsCreateModalOpen(false)
      setFormData(createInitialFormData(selectedSiteId || ''))
    } catch (err) {
      console.error('Failed to create franchise content:', err)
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
      console.error('Failed to update franchise content:', err)
    }
  }

  const handleDelete = async () => {
    if (!selectedItem) return
    try {
      await deleteMutation.mutateAsync(selectedItem.id)
      setIsDeleteModalOpen(false)
      setSelectedItem(null)
    } catch (err) {
      console.error('Failed to delete franchise content:', err)
    }
  }

  const columns = useMemo<ColumnDef<FranchiseConfig, any>[]>(
    () => [
      columnHelper.accessor((row) => row.hero?.title?.line1, {
        id: 'heroTitle',
        header: t('Hero Title'),
        cell: (info) => (
          <span className="text-sm font-medium text-card-foreground">{info.getValue() || '-'}</span>
        ),
      }),
      columnHelper.accessor('languageCode', {
        header: t('Language'),
        cell: (info) => (
          <span className="text-sm text-muted-foreground font-mono">{info.getValue()}</span>
        ),
      }),
      columnHelper.display({
        id: 'slidesCount',
        header: t('Why Invest Slides'),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.whyInvest?.slides?.length ?? 0}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'galleryCount',
        header: t('Gallery'),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.gallery?.images?.length ?? 0}
          </span>
        ),
      }),
      columnHelper.accessor('createdAt', {
        header: t('Created At'),
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {new Date(info.getValue()).toLocaleDateString()}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="text-right block">{t('Actions')}</span>,
        cell: ({ row }) => (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => openEditModal(row.original)}
              className="text-primary hover:text-primary/80"
              title={t('Edit')}
            >
              <EditIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => openDeleteModal(row.original)}
              className="text-red-600 hover:text-red-800"
              title={t('Delete')}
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

  const deleteLabel =
    selectedItem?.hero?.title?.line1 || selectedItem?.seo?.title || t('Untitled')

  return (
    <Layout>
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-lg border border-border p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-card-foreground">{t('Franchises')}</h2>
              <p className="text-muted-foreground mt-1">
                {t(
                  'Manage the franchises microsite content (navigation, hero, why invest, download CTA, gallery, steps, WhatsApp, contact and SEO)'
                )}
              </p>
            </div>
            <button
              onClick={() => {
                if (!selectedSiteId) return
                setFormData(createInitialFormData(selectedSiteId))
                setIsCreateModalOpen(true)
              }}
              disabled={!selectedSiteId}
              title={!selectedSiteId ? t('Select a site in the sidebar first') : undefined}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <PlusIcon className="w-5 h-5" />
              {t('Create Content')}
            </button>
          </div>

          <div className="mb-6 flex flex-wrap gap-4">
            <select
              value={filterLanguage}
              onChange={(e) => {
                setFilterLanguage(e.target.value)
                setPage(1)
              }}
              className="w-48 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">{t('All languages')}</option>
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
              <p className="mt-4 text-muted-foreground">{t('Loading franchise content...')}</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-500">{t('Failed to load franchise content')}</p>
            </div>
          ) : !data?.data.length ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">{t('No franchise content found')}</p>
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
        <FranchiseFormModal
          title={t('Create Franchise Content')}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleCreate}
          onClose={() => {
            setIsCreateModalOpen(false)
            setFormData(createInitialFormData(selectedSiteId || ''))
          }}
          isSubmitting={createMutation.isPending}
          submitLabel={t('Create')}
          languages={languagesData?.data || []}
          sites={sitesData?.data || []}
          onOpenMediaPicker={setMediaPickerTarget}
        />
      )}

      {isEditModalOpen && selectedItem && (
        <FranchiseFormModal
          title={t('Edit Franchise Content')}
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
          submitLabel={t('Update')}
          languages={languagesData?.data || []}
          sites={sitesData?.data || []}
          onOpenMediaPicker={setMediaPickerTarget}
        />
      )}

      {isDeleteModalOpen && selectedItem && (
        <Modal
          title={t('Delete Franchise Content')}
          onClose={() => {
            setIsDeleteModalOpen(false)
            setSelectedItem(null)
          }}
        >
          <div className="p-6 space-y-4">
            <p className="text-card-foreground">
              {t('Are you sure you want to delete "')}
              <strong>{deleteLabel}</strong>
              {` (${selectedItem.languageCode})`}
              {t('? This action cannot be undone.')}
            </p>
            <DeleteEverywhereNotice type="franchise" itemKey={selectedItem.id} />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false)
                  setSelectedItem(null)
                }}
                className="px-4 py-2 border border-border rounded-lg hover:bg-secondary"
              >
                {t('Cancel')}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? t('Deleting...') : t('Delete')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <MediaPicker
        isOpen={mediaPickerTarget !== null}
        onClose={() => setMediaPickerTarget(null)}
        onSelect={handleMediaSelect}
        title={t('Select Image')}
      />
    </Layout>
  )
}

function ImagePickerControl({
  label,
  previewUrl,
  onSelect,
  onClear,
}: {
  label: string
  previewUrl: string
  onSelect: () => void
  onClear: () => void
}) {
  const { t } = useTranslation()
  return (
    <div>
      <label className="block text-sm font-medium text-card-foreground mb-2">{label}</label>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSelect}
          className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80 transition-colors flex items-center gap-2"
        >
          <PhotoIcon className="w-5 h-5" />
          {t('Select')}
        </button>
        {previewUrl && (
          <>
            <img
              src={previewUrl}
              alt={label}
              className="w-12 h-12 object-cover rounded border border-border"
            />
            <button type="button" onClick={onClear} className="p-2 text-red-600 hover:text-red-800">
              <XIcon className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function FranchiseFormModal({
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
  formData: FranchiseFormData
  setFormData: React.Dispatch<React.SetStateAction<FranchiseFormData>>
  onSubmit: (e: React.FormEvent) => void
  itemKey?: string
  onClose: () => void
  isSubmitting: boolean
  submitLabel: string
  languages: { code: string; name: string; nativeName: string }[]
  sites: { id: string; name: string }[]
  onOpenMediaPicker: (target: MediaPickerTarget) => void
}) {
  const { t } = useTranslation()

  const setHero = <K extends keyof FranchiseHero>(key: K, value: FranchiseHero[K]) =>
    setFormData({ ...formData, hero: { ...formData.hero, [key]: value } })

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-5xl" scrollBody>
      <form onSubmit={onSubmit} className="p-6 space-y-8">
        <Section title={t('Basic Information')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t('Site *')}
              </label>
              <select
                value={formData.siteId}
                required
                disabled
                className="w-full px-4 py-2 bg-secondary border border-border rounded-lg cursor-not-allowed opacity-75"
              >
                <option value="">{t('Select a site')}</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground mt-1">
                {t('Site is automatically set from the sidebar selector')}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-card-foreground mb-2">
                {t('Language *')}
              </label>
              <select
                value={formData.languageCode}
                onChange={(e) => setFormData({ ...formData, languageCode: e.target.value })}
                required
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">{t('Select language')}</option>
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {languageLabel(lang, t)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Section>

        <Section title={t('Navigation')}>
          <RepeaterField
            items={formData.navigation}
            getKey={(item) => item.key}
            addLabel={t('Add Nav Item')}
            onAdd={() =>
              setFormData((prev) => ({
                ...prev,
                navigation: [
                  ...prev.navigation,
                  { key: `new-${Date.now()}`, label: '', href: '' },
                ],
              }))
            }
            onRemove={(index) =>
              setFormData((prev) => ({
                ...prev,
                navigation: prev.navigation.filter((_, i) => i !== index),
              }))
            }
            onMove={(index, direction) =>
              setFormData((prev) => ({
                ...prev,
                navigation: moveItem(prev.navigation, index, direction),
              }))
            }
            itemLabel={(item, index) => item.label || `Item ${index + 1}`}
            emptyMessage={t('No navigation items yet.')}
            renderItem={(item, index) => (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <TextField
                  label={t('Label')}
                  value={item.label}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      navigation: prev.navigation.map((it, i) =>
                        i === index ? { ...it, label: v } : it
                      ),
                    }))
                  }
                />
                <TextField
                  label={t('Href')}
                  value={item.href}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      navigation: prev.navigation.map((it, i) =>
                        i === index ? { ...it, href: v } : it
                      ),
                    }))
                  }
                />
              </div>
            )}
          />
        </Section>

        <Section title={t('Hero')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Title Line 1')}
              value={formData.hero.title.line1}
              onChange={(v) =>
                setHero('title', { ...formData.hero.title, line1: v })
              }
            />
            <TextField
              label={t('Title Line 2')}
              value={formData.hero.title.line2}
              onChange={(v) =>
                setHero('title', { ...formData.hero.title, line2: v })
              }
            />
            <TextField
              label={t('Title Line 3')}
              value={formData.hero.title.line3}
              onChange={(v) =>
                setHero('title', { ...formData.hero.title, line3: v })
              }
            />
            <TextField
              label={t('Title Line 4')}
              value={formData.hero.title.line4}
              onChange={(v) =>
                setHero('title', { ...formData.hero.title, line4: v })
              }
            />
          </div>
          <TextField
            label={t('Description')}
            value={formData.hero.description}
            onChange={(v) => setHero('description', v)}
            textarea
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <TextField
              label={t('Subtext Before')}
              value={formData.hero.subtextBefore}
              onChange={(v) => setHero('subtextBefore', v)}
            />
            <TextField
              label={t('Subtext Highlight')}
              value={formData.hero.subtextHighlight}
              onChange={(v) => setHero('subtextHighlight', v)}
            />
            <TextField
              label={t('Subtext After')}
              value={formData.hero.subtextAfter}
              onChange={(v) => setHero('subtextAfter', v)}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('CTA Text')}
              value={formData.hero.cta.text}
              onChange={(v) => setHero('cta', { ...formData.hero.cta, text: v })}
            />
            <TextField
              label={t('CTA Href')}
              value={formData.hero.cta.href}
              onChange={(v) => setHero('cta', { ...formData.hero.cta, href: v })}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImagePickerControl
              label={t('Logo')}
              previewUrl={formData.hero.logo}
              onSelect={() => onOpenMediaPicker({ kind: 'heroLogo' })}
              onClear={() => setHero('logo', '')}
            />
            <ImagePickerControl
              label={t('Hero Image')}
              previewUrl={formData.hero.image}
              onSelect={() => onOpenMediaPicker({ kind: 'heroImage' })}
              onClear={() => setHero('image', '')}
            />
            <ImagePickerControl
              label={t('Palm Left')}
              previewUrl={formData.hero.palmLeft}
              onSelect={() => onOpenMediaPicker({ kind: 'heroPalmLeft' })}
              onClear={() => setHero('palmLeft', '')}
            />
            <ImagePickerControl
              label={t('Palm Right')}
              previewUrl={formData.hero.palmRight}
              onSelect={() => onOpenMediaPicker({ kind: 'heroPalmRight' })}
              onClear={() => setHero('palmRight', '')}
            />
          </div>
        </Section>

        <Section title={t('Why Invest')}>
          <TextField
            label={t('Title')}
            value={formData.whyInvest.title}
            onChange={(v) =>
              setFormData({ ...formData, whyInvest: { ...formData.whyInvest, title: v } })
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('CTA Text')}
              value={formData.whyInvest.cta.text}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  whyInvest: {
                    ...formData.whyInvest,
                    cta: { ...formData.whyInvest.cta, text: v },
                  },
                })
              }
            />
            <TextField
              label={t('CTA Href')}
              value={formData.whyInvest.cta.href}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  whyInvest: {
                    ...formData.whyInvest,
                    cta: { ...formData.whyInvest.cta, href: v },
                  },
                })
              }
            />
          </div>
          <RepeaterField
            items={formData.whyInvest.slides}
            getKey={(item) => item.key}
            addLabel={t('Add Slide')}
            onAdd={() =>
              setFormData((prev) => ({
                ...prev,
                whyInvest: {
                  ...prev.whyInvest,
                  slides: [
                    ...prev.whyInvest.slides,
                    { key: `new-${Date.now()}`, image: '', alt: '' },
                  ],
                },
              }))
            }
            onRemove={(index) =>
              setFormData((prev) => ({
                ...prev,
                whyInvest: {
                  ...prev.whyInvest,
                  slides: prev.whyInvest.slides.filter((_, i) => i !== index),
                },
              }))
            }
            onMove={(index, direction) =>
              setFormData((prev) => ({
                ...prev,
                whyInvest: {
                  ...prev.whyInvest,
                  slides: moveItem(prev.whyInvest.slides, index, direction),
                },
              }))
            }
            itemLabel={(item, index) => item.alt || `Slide ${index + 1}`}
            emptyMessage={t('No slides yet.')}
            renderItem={(item, index) => (
              <div className="space-y-3">
                <TextField
                  label={t('Alt Text')}
                  value={item.alt}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      whyInvest: {
                        ...prev.whyInvest,
                        slides: prev.whyInvest.slides.map((it, i) =>
                          i === index ? { ...it, alt: v } : it
                        ),
                      },
                    }))
                  }
                />
                <ImagePickerControl
                  label={t('Image')}
                  previewUrl={item.image}
                  onSelect={() => onOpenMediaPicker({ kind: 'whyInvestSlide', index })}
                  onClear={() =>
                    setFormData((prev) => ({
                      ...prev,
                      whyInvest: {
                        ...prev.whyInvest,
                        slides: prev.whyInvest.slides.map((it, i) =>
                          i === index ? { ...it, image: '' } : it
                        ),
                      },
                    }))
                  }
                />
              </div>
            )}
          />
        </Section>

        <Section title={t('Download CTA')}>
          <TextField
            label={t('Title')}
            value={formData.ctaDownload.title}
            onChange={(v) =>
              setFormData({
                ...formData,
                ctaDownload: { ...formData.ctaDownload, title: v },
              })
            }
          />
          <TextField
            label={t('Text')}
            value={formData.ctaDownload.text}
            onChange={(v) =>
              setFormData({
                ...formData,
                ctaDownload: { ...formData.ctaDownload, text: v },
              })
            }
            textarea
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Button Text')}
              value={formData.ctaDownload.button.text}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  ctaDownload: {
                    ...formData.ctaDownload,
                    button: { ...formData.ctaDownload.button, text: v },
                  },
                })
              }
            />
            <TextField
              label={t('Button Href')}
              value={formData.ctaDownload.button.href}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  ctaDownload: {
                    ...formData.ctaDownload,
                    button: { ...formData.ctaDownload.button, href: v },
                  },
                })
              }
            />
          </div>
        </Section>

        <Section title={t('Gallery')}>
          <TextField
            label={t('Title')}
            value={formData.gallery.title}
            onChange={(v) =>
              setFormData({ ...formData, gallery: { ...formData.gallery, title: v } })
            }
          />
          <ImagePickerControl
            label={t('Center Icon')}
            previewUrl={formData.gallery.centerIcon}
            onSelect={() => onOpenMediaPicker({ kind: 'galleryCenterIcon' })}
            onClear={() =>
              setFormData({
                ...formData,
                gallery: { ...formData.gallery, centerIcon: '' },
              })
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('CTA Text')}
              value={formData.gallery.cta.text}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  gallery: {
                    ...formData.gallery,
                    cta: { ...formData.gallery.cta, text: v },
                  },
                })
              }
            />
            <TextField
              label={t('CTA Href')}
              value={formData.gallery.cta.href}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  gallery: {
                    ...formData.gallery,
                    cta: { ...formData.gallery.cta, href: v },
                  },
                })
              }
            />
          </div>
          <RepeaterField
            items={formData.gallery.images}
            getKey={(item) => item.key}
            addLabel={t('Add Image')}
            onAdd={() =>
              setFormData((prev) => ({
                ...prev,
                gallery: {
                  ...prev.gallery,
                  images: [
                    ...prev.gallery.images,
                    { key: `new-${Date.now()}`, src: '', alt: '' },
                  ],
                },
              }))
            }
            onRemove={(index) =>
              setFormData((prev) => ({
                ...prev,
                gallery: {
                  ...prev.gallery,
                  images: prev.gallery.images.filter((_, i) => i !== index),
                },
              }))
            }
            onMove={(index, direction) =>
              setFormData((prev) => ({
                ...prev,
                gallery: {
                  ...prev.gallery,
                  images: moveItem(prev.gallery.images, index, direction),
                },
              }))
            }
            itemLabel={(item, index) => item.alt || `Image ${index + 1}`}
            emptyMessage={t('No gallery images yet.')}
            renderItem={(item, index) => (
              <div className="space-y-3">
                <TextField
                  label={t('Alt Text')}
                  value={item.alt}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      gallery: {
                        ...prev.gallery,
                        images: prev.gallery.images.map((it, i) =>
                          i === index ? { ...it, alt: v } : it
                        ),
                      },
                    }))
                  }
                />
                <ImagePickerControl
                  label={t('Image')}
                  previewUrl={item.src}
                  onSelect={() => onOpenMediaPicker({ kind: 'galleryImage', index })}
                  onClear={() =>
                    setFormData((prev) => ({
                      ...prev,
                      gallery: {
                        ...prev.gallery,
                        images: prev.gallery.images.map((it, i) =>
                          i === index ? { ...it, src: '' } : it
                        ),
                      },
                    }))
                  }
                />
              </div>
            )}
          />
        </Section>

        <Section title={t('Steps')}>
          <RepeaterField
            items={formData.steps.items}
            getKey={(item) => item.key}
            addLabel={t('Add Step')}
            onAdd={() =>
              setFormData((prev) => ({
                ...prev,
                steps: {
                  ...prev.steps,
                  items: [
                    ...prev.steps.items,
                    { key: `new-${Date.now()}`, icon: '', title: '', description: '' },
                  ],
                },
              }))
            }
            onRemove={(index) =>
              setFormData((prev) => ({
                ...prev,
                steps: {
                  ...prev.steps,
                  items: prev.steps.items.filter((_, i) => i !== index),
                },
              }))
            }
            onMove={(index, direction) =>
              setFormData((prev) => ({
                ...prev,
                steps: {
                  ...prev.steps,
                  items: moveItem(prev.steps.items, index, direction),
                },
              }))
            }
            itemLabel={(item, index) => item.title || `Step ${index + 1}`}
            emptyMessage={t('No steps yet.')}
            renderItem={(item, index) => (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <TextField
                    label={t('Title')}
                    value={item.title}
                    onChange={(v) =>
                      setFormData((prev) => ({
                        ...prev,
                        steps: {
                          ...prev.steps,
                          items: prev.steps.items.map((it, i) =>
                            i === index ? { ...it, title: v } : it
                          ),
                        },
                      }))
                    }
                  />
                  <ImagePickerControl
                    label={t('Icon')}
                    previewUrl={item.icon}
                    onSelect={() => onOpenMediaPicker({ kind: 'stepIcon', index })}
                    onClear={() =>
                      setFormData((prev) => ({
                        ...prev,
                        steps: {
                          ...prev.steps,
                          items: prev.steps.items.map((it, i) =>
                            i === index ? { ...it, icon: '' } : it
                          ),
                        },
                      }))
                    }
                  />
                </div>
                <TextField
                  label={t('Description')}
                  value={item.description}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      steps: {
                        ...prev.steps,
                        items: prev.steps.items.map((it, i) =>
                          i === index ? { ...it, description: v } : it
                        ),
                      },
                    }))
                  }
                  textarea
                />
              </div>
            )}
          />
        </Section>

        <Section title={t('WhatsApp Contact')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Phone (with country code)')}
              value={formData.whatsapp.phone}
              placeholder="50488368730"
              onChange={(v) =>
                setFormData({
                  ...formData,
                  whatsapp: { ...formData.whatsapp, phone: v },
                })
              }
            />
            <TextField
              label={t('Label')}
              value={formData.whatsapp.label}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  whatsapp: { ...formData.whatsapp, label: v },
                })
              }
            />
          </div>
          <TextField
            label={t('Prefilled Message')}
            value={formData.whatsapp.message}
            onChange={(v) =>
              setFormData({
                ...formData,
                whatsapp: { ...formData.whatsapp, message: v },
              })
            }
            textarea
          />
        </Section>

        <Section title={t('Contact Form')}>
          <TextField
            label={t('Title')}
            value={formData.contact.title}
            onChange={(v) =>
              setFormData({ ...formData, contact: { ...formData.contact, title: v } })
            }
          />
          <TextField
            label={t('Subtitle')}
            value={formData.contact.subtitle}
            onChange={(v) =>
              setFormData({
                ...formData,
                contact: { ...formData.contact, subtitle: v },
              })
            }
            textarea
          />
          <TextField
            label={t('Button Text')}
            value={formData.contact.buttonText}
            onChange={(v) =>
              setFormData({
                ...formData,
                contact: { ...formData.contact, buttonText: v },
              })
            }
          />
          <TextField
            label={t('Disclaimer')}
            value={formData.contact.disclaimer}
            onChange={(v) =>
              setFormData({
                ...formData,
                contact: { ...formData.contact, disclaimer: v },
              })
            }
            textarea
          />
          <h5 className="text-sm font-medium text-card-foreground pt-2">
            {t('Success Modal')}
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Badge')}
              value={formData.contact.successModal.badge}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  contact: {
                    ...formData.contact,
                    successModal: { ...formData.contact.successModal, badge: v },
                  },
                })
              }
            />
            <TextField
              label={t('Title')}
              value={formData.contact.successModal.title}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  contact: {
                    ...formData.contact,
                    successModal: { ...formData.contact.successModal, title: v },
                  },
                })
              }
            />
          </div>
          <TextField
            label={t('Message')}
            value={formData.contact.successModal.message}
            onChange={(v) =>
              setFormData({
                ...formData,
                contact: {
                  ...formData.contact,
                  successModal: { ...formData.contact.successModal, message: v },
                },
              })
            }
            textarea
          />
          <TextField
            label={t('Button Text')}
            value={formData.contact.successModal.buttonText}
            onChange={(v) =>
              setFormData({
                ...formData,
                contact: {
                  ...formData.contact,
                  successModal: { ...formData.contact.successModal, buttonText: v },
                },
              })
            }
          />
        </Section>

        <Section title={t('SEO')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Site Name')}
              value={formData.seo.siteName}
              onChange={(v) =>
                setFormData({ ...formData, seo: { ...formData.seo, siteName: v } })
              }
            />
            <TextField
              label={t('Title')}
              value={formData.seo.title}
              onChange={(v) =>
                setFormData({ ...formData, seo: { ...formData.seo, title: v } })
              }
            />
          </div>
          <TextField
            label={t('Description')}
            value={formData.seo.description}
            onChange={(v) =>
              setFormData({ ...formData, seo: { ...formData.seo, description: v } })
            }
            textarea
          />
          <TextField
            label={t('Keywords')}
            value={formData.seo.keywords}
            onChange={(v) =>
              setFormData({ ...formData, seo: { ...formData.seo, keywords: v } })
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImagePickerControl
              label={t('OG Image')}
              previewUrl={formData.seo.ogImage}
              onSelect={() => onOpenMediaPicker({ kind: 'seoOgImage' })}
              onClear={() =>
                setFormData({ ...formData, seo: { ...formData.seo, ogImage: '' } })
              }
            />
            <TextField
              label={t('OG Image Alt')}
              value={formData.seo.ogImageAlt}
              onChange={(v) =>
                setFormData({ ...formData, seo: { ...formData.seo, ogImageAlt: v } })
              }
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Locale')}
              value={formData.seo.locale}
              onChange={(v) =>
                setFormData({ ...formData, seo: { ...formData.seo, locale: v } })
              }
            />
            <TextField
              label={t('Theme Color')}
              value={formData.seo.themeColor}
              onChange={(v) =>
                setFormData({ ...formData, seo: { ...formData.seo, themeColor: v } })
              }
            />
          </div>
          <ImagePickerControl
            label={t('Favicon')}
            previewUrl={formData.seo.favicon}
            onSelect={() => onOpenMediaPicker({ kind: 'seoFavicon' })}
            onClear={() =>
              setFormData({ ...formData, seo: { ...formData.seo, favicon: '' } })
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Organization Name')}
              value={formData.seo.organizationName}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  seo: { ...formData.seo, organizationName: v },
                })
              }
            />
            <TextField
              label={t('Organization URL')}
              value={formData.seo.organizationUrl}
              onChange={(v) =>
                setFormData({
                  ...formData,
                  seo: { ...formData.seo, organizationUrl: v },
                })
              }
            />
          </div>
          <TextField
            label={t('Author')}
            value={formData.seo.author}
            onChange={(v) =>
              setFormData({ ...formData, seo: { ...formData.seo, author: v } })
            }
          />
        </Section>

        <DeployTargets type="franchise" itemKey={itemKey} onRestored={onClose} />
        <div className="flex justify-end gap-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-border rounded-lg hover:bg-secondary transition-colors"
          >
            {t('Cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !formData.siteId}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? t('Saving...') : <SaveLabel type="franchise" itemKey={itemKey} fallback={submitLabel} />}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <h4 className="text-sm font-semibold text-card-foreground border-b border-border pb-2">
        {title}
      </h4>
      {children}
    </div>
  )
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function EditIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
      />
    </svg>
  )
}

function DeleteIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
      />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function PhotoIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
      />
    </svg>
  )
}
