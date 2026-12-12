import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { useTranslation } from 'react-i18next'
import { DeleteEverywhereNotice, DeployTargets, SaveLabel } from '@/components/content-deploy'
import ModulePage, { ModuleSection } from '@/components/ModulePage'
import TextField from '@/components/TextField'
import MediaPicker from '@/components/MediaPicker'
import Modal from '@/components/Modal'
import Pagination from '@/components/Pagination'
import RepeaterField, { StringRepeaterField } from '@/components/RepeaterField'
import { useSite } from '@/contexts/SiteContext'
import { useContentLanguage } from '@/lib/contentLanguage'
import type { MultimediaResponse } from '@/actions/multimedia'
import {
  emptyPromotionDetail,
  emptyPromotionPageUI,
  type CreatePromotionRequest,
  type PromotionDetail,
  type PromotionDetailFaqItem,
  type PromotionDetailPrizeItem,
  type PromotionDetailStepItem,
  type PromotionMeta,
  type PromotionPageUI,
  type PromotionResponse,
  type UpsertPromotionPageConfigRequest,
} from '@/actions/promotions'
import { usePromotionPage, usePromotionsList } from '@/queries/promotions'
import {
  useCreatePromotion,
  useDeletePromotion,
  useUpdatePromotion,
  useUpsertPromotionPage,
} from '@/mutations/promotions'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from '@tanstack/react-table'

const columnHelper = createColumnHelper<PromotionResponse>()

interface PageFormData {
  meta: PromotionMeta
  ui: PromotionPageUI
}

interface ItemFormData {
  slug: string
  image: string
  description: string
  urls: string[]
  termsUrl: string
  startDate: string
  endDate: string
  sortOrder: number
  isPublished: boolean
  detail: PromotionDetail
}

type MediaTarget =
  | { kind: 'itemImage' }
  | { kind: 'detailHero'; field: keyof Pick<PromotionDetail['hero'], 'backgroundImage' | 'backgroundImageMobile' | 'image' | 'imageMobile'> }

function mediaUrl(media: MultimediaResponse, variant?: string): string {
  if (variant === 'thumbnail') return media.thumbnailUrl || media.originalUrl || ''
  if (variant === 'seo') return media.seoUrl || media.originalUrl || ''
  return media.originalUrl || media.thumbnailUrl || ''
}

function emptyPageForm(): PageFormData {
  return { meta: { title: '', description: '' }, ui: emptyPromotionPageUI() }
}

function emptyItemForm(): ItemFormData {
  return {
    slug: '',
    image: '',
    description: '',
    urls: [],
    termsUrl: '',
    startDate: '',
    endDate: '',
    sortOrder: 0,
    isPublished: true,
    detail: emptyPromotionDetail(),
  }
}

function itemToForm(item: PromotionResponse): ItemFormData {
  const detail = item.detail ?? emptyPromotionDetail()
  return {
    slug: item.slug ?? '',
    image: item.image ?? '',
    description: item.description ?? '',
    urls: item.urls ?? [],
    termsUrl: item.termsUrl ?? '',
    startDate: item.startDate ?? '',
    endDate: item.endDate ?? '',
    sortOrder: item.sortOrder ?? 0,
    isPublished: item.isPublished ?? false,
    detail: {
      hero: {
        title: detail.hero?.title ?? '',
        subtitle: detail.hero?.subtitle ?? '',
        description: detail.hero?.description ?? '',
        buttonText: detail.hero?.buttonText ?? '',
        buttonUrl: detail.hero?.buttonUrl ?? '',
        backgroundImage: detail.hero?.backgroundImage ?? '',
        backgroundImageMobile: detail.hero?.backgroundImageMobile ?? '',
        image: detail.hero?.image ?? '',
        imageMobile: detail.hero?.imageMobile ?? '',
      },
      about: {
        title: detail.about?.title ?? '',
        content: detail.about?.content ?? [],
      },
      steps: {
        title: detail.steps?.title ?? '',
        items: (detail.steps?.items ?? []).map((step) => ({
          title: step.title ?? '',
          description: step.description ?? '',
        })),
      },
      prizes: {
        title: detail.prizes?.title ?? '',
        items: (detail.prizes?.items ?? []).map((prize) => ({ title: prize.title ?? '' })),
        buttonText: detail.prizes?.buttonText ?? '',
        buttonUrl: detail.prizes?.buttonUrl ?? '',
      },
      terms: {
        title: detail.terms?.title ?? '',
        description: detail.terms?.description ?? '',
        buttonText: detail.terms?.buttonText ?? '',
        url: detail.terms?.url ?? '',
      },
      faqs: {
        title: detail.faqs?.title ?? '',
        items: (detail.faqs?.items ?? []).map((faq) => ({
          q: faq.q ?? '',
          a: faq.a ?? '',
          title: faq.title ?? '',
        })),
      },
    },
  }
}

function formToPayload(form: ItemFormData): Omit<CreatePromotionRequest, 'siteId' | 'languageCode'> {
  return {
    slug: form.slug,
    image: form.image,
    description: form.description,
    urls: form.urls,
    termsUrl: form.termsUrl,
    startDate: form.startDate,
    endDate: form.endDate,
    sortOrder: Number(form.sortOrder) || 0,
    isPublished: form.isPublished,
    detail: form.detail,
  }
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

function CollapsibleSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details open={defaultOpen} className="border border-border rounded-lg overflow-hidden">
      <summary className="cursor-pointer px-4 py-3 bg-secondary/40 text-sm font-semibold text-card-foreground select-none">
        {title}
      </summary>
      <div className="p-4 space-y-4">{children}</div>
    </details>
  )
}

function SharedUiForm() {
  const { t } = useTranslation()
  const { selectedSiteId } = useSite()
  const languageCode = useContentLanguage()
  const { data, isLoading, error } = usePromotionPage(
    selectedSiteId && languageCode ? { siteId: selectedSiteId, languageCode } : null
  )
  const upsertMutation = useUpsertPromotionPage()
  const [form, setForm] = useState<PageFormData>(emptyPageForm)
  const [mediaOpen, setMediaOpen] = useState(false)

  useEffect(() => {
    if (data) {
      setForm({
        meta: { title: data.meta?.title ?? '', description: data.meta?.description ?? '' },
        ui: {
          sections: {
            activeTitle: data.ui?.sections?.activeTitle ?? '',
            endedTitle: data.ui?.sections?.endedTitle ?? '',
          },
          labels: {
            activeBadge: data.ui?.labels?.activeBadge ?? '',
            endedBadge: data.ui?.labels?.endedBadge ?? '',
            validity: data.ui?.labels?.validity ?? '',
            viewPromo: data.ui?.labels?.viewPromo ?? '',
          },
          emptyState: {
            title: data.ui?.emptyState?.title ?? '',
            description: data.ui?.emptyState?.description ?? '',
          },
          cta: {
            title: data.ui?.cta?.title ?? '',
            description: data.ui?.cta?.description ?? '',
            buttonText: data.ui?.cta?.buttonText ?? '',
            buttonUrl: data.ui?.cta?.buttonUrl ?? '',
            image: data.ui?.cta?.image ?? '',
          },
        },
      })
    } else if (!isLoading) {
      setForm(emptyPageForm())
    }
  }, [data, isLoading])

  const save = async () => {
    if (!selectedSiteId || !languageCode) return
    const payload: UpsertPromotionPageConfigRequest = {
      siteId: selectedSiteId,
      languageCode,
      meta: form.meta,
      ui: form.ui,
    }
    await upsertMutation.mutateAsync(payload)
  }

  if (isLoading) {
    return (
      <ModuleSection title={t('promotions.sharedUi')}>
        <p className="text-muted-foreground">{t('Loading...')}</p>
      </ModuleSection>
    )
  }

  if (error) {
    return (
      <ModuleSection title={t('promotions.sharedUi')}>
        <p className="text-red-500">{t('Could not load the content')}</p>
      </ModuleSection>
    )
  }

  return (
    <>
      <ModuleSection
        title={t('promotions.sharedUi')}
        description={t('promotions.sharedUiDescription')}
        actions={
          <button
            type="button"
            onClick={() => void save()}
            disabled={upsertMutation.isPending || !selectedSiteId || !languageCode}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {upsertMutation.isPending ? t('Saving...') : <SaveLabel type="promotion_page" itemKey={data?.id} fallback={t('Save changes')} />}
          </button>
        }
      >
        <DeployTargets type="promotion_page" itemKey={data?.id} saving={upsertMutation.isPending} />
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          {t('promotions.listingHeroHelp')}
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
              {t('promotions.meta')}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField
                label={t('promotions.metaTitle')}
                value={form.meta.title}
                onChange={(v) => setForm((prev) => ({ ...prev, meta: { ...prev.meta, title: v } }))}
              />
              <div className="md:col-span-2">
                <TextField
                  label={t('promotions.metaDescription')}
                  value={form.meta.description}
                  onChange={(v) =>
                    setForm((prev) => ({ ...prev, meta: { ...prev.meta, description: v } }))
                  }
                  textarea
                />
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
              {t('promotions.sections')}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField
                label={t('promotions.activeTitle')}
                value={form.ui.sections.activeTitle}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, sections: { ...prev.ui.sections, activeTitle: v } },
                  }))
                }
                textarea
              />
              <TextField
                label={t('promotions.endedTitle')}
                value={form.ui.sections.endedTitle}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, sections: { ...prev.ui.sections, endedTitle: v } },
                  }))
                }
                textarea
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
              {t('promotions.labels')}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField
                label={t('promotions.activeBadge')}
                value={form.ui.labels.activeBadge}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, labels: { ...prev.ui.labels, activeBadge: v } },
                  }))
                }
              />
              <TextField
                label={t('promotions.endedBadge')}
                value={form.ui.labels.endedBadge}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, labels: { ...prev.ui.labels, endedBadge: v } },
                  }))
                }
              />
              <TextField
                label={t('promotions.validity')}
                value={form.ui.labels.validity}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, labels: { ...prev.ui.labels, validity: v } },
                  }))
                }
              />
              <TextField
                label={t('promotions.viewPromo')}
                value={form.ui.labels.viewPromo}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, labels: { ...prev.ui.labels, viewPromo: v } },
                  }))
                }
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
              {t('promotions.emptyState')}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField
                label={t('Title')}
                value={form.ui.emptyState.title}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, emptyState: { ...prev.ui.emptyState, title: v } },
                  }))
                }
              />
              <div className="md:col-span-2">
                <TextField
                  label={t('Description')}
                  value={form.ui.emptyState.description}
                  onChange={(v) =>
                    setForm((prev) => ({
                      ...prev,
                      ui: { ...prev.ui, emptyState: { ...prev.ui.emptyState, description: v } },
                    }))
                  }
                  textarea
                />
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
              {t('promotions.cta')}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField
                label={t('Title')}
                value={form.ui.cta.title}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, cta: { ...prev.ui.cta, title: v } },
                  }))
                }
                textarea
              />
              <div className="md:col-span-2">
                <TextField
                  label={t('Description')}
                  value={form.ui.cta.description}
                  onChange={(v) =>
                    setForm((prev) => ({
                      ...prev,
                      ui: { ...prev.ui, cta: { ...prev.ui.cta, description: v } },
                    }))
                  }
                  textarea
                />
              </div>
              <TextField
                label={t('Button Text')}
                value={form.ui.cta.buttonText}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, cta: { ...prev.ui.cta, buttonText: v } },
                  }))
                }
              />
              <TextField
                label={t('Button URL')}
                value={form.ui.cta.buttonUrl}
                onChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, cta: { ...prev.ui.cta, buttonUrl: v } },
                  }))
                }
              />
              <ImagePickerControl
                label={t('Image')}
                previewUrl={form.ui.cta.image}
                onSelect={() => setMediaOpen(true)}
                onClear={() =>
                  setForm((prev) => ({
                    ...prev,
                    ui: { ...prev.ui, cta: { ...prev.ui.cta, image: '' } },
                  }))
                }
              />
            </div>
          </div>
        </div>
      </ModuleSection>

      <MediaPicker
        isOpen={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(media, variant) => {
          setForm((prev) => ({
            ...prev,
            ui: { ...prev.ui, cta: { ...prev.ui.cta, image: mediaUrl(media, variant) } },
          }))
          setMediaOpen(false)
        }}
        title={t('Select Image')}
      />
    </>
  )
}

function ItemsList() {
  const { t } = useTranslation()
  const { selectedSiteId } = useSite()
  const languageCode = useContentLanguage()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selected, setSelected] = useState<PromotionResponse | null>(null)
  const [form, setForm] = useState<ItemFormData>(emptyItemForm)
  const [mediaTarget, setMediaTarget] = useState<MediaTarget | null>(null)

  const { data, isLoading, error } = usePromotionsList(
    {
      siteId: selectedSiteId || undefined,
      languageCode: languageCode || undefined,
      page,
      pageSize,
    },
    { enabled: !!selectedSiteId && !!languageCode }
  )
  const createMutation = useCreatePromotion()
  const updateMutation = useUpdatePromotion()
  const deleteMutation = useDeletePromotion()

  const openCreate = () => {
    setForm(emptyItemForm())
    setIsCreateOpen(true)
  }

  const openEdit = (item: PromotionResponse) => {
    setSelected(item)
    setForm(itemToForm(item))
    setIsEditOpen(true)
  }

  const openDelete = (item: PromotionResponse) => {
    setSelected(item)
    setIsDeleteOpen(true)
  }

  const handleMediaSelect = (media: MultimediaResponse, variant?: string) => {
    if (!mediaTarget) return
    const url = mediaUrl(media, variant)
    setForm((prev) => {
      switch (mediaTarget.kind) {
        case 'itemImage':
          return { ...prev, image: url }
        case 'detailHero':
          return {
            ...prev,
            detail: {
              ...prev.detail,
              hero: { ...prev.detail.hero, [mediaTarget.field]: url },
            },
          }
        default: {
          const _exhaustive: never = mediaTarget
          void _exhaustive
          return prev
        }
      }
    })
    setMediaTarget(null)
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedSiteId || !languageCode) return
    const payload = formToPayload(form)
    await createMutation.mutateAsync({
      ...payload,
      siteId: selectedSiteId,
      languageCode,
    })
    setIsCreateOpen(false)
    setForm(emptyItemForm())
  }

  const handleEdit = async (e: FormEvent) => {
    e.preventDefault()
    if (!selected) return
    const payload = formToPayload(form)
    await updateMutation.mutateAsync({
      id: selected.id,
      data: {
        ...payload,
        languageCode,
      },
    })
    setIsEditOpen(false)
    setSelected(null)
    setForm(emptyItemForm())
  }

  const handleDelete = async () => {
    if (!selected) return
    await deleteMutation.mutateAsync(selected.id)
    setIsDeleteOpen(false)
    setSelected(null)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<PromotionResponse, any>[]>(
    () => [
      columnHelper.accessor('sortOrder', {
        header: t('promotions.sortOrder'),
        cell: (info) => (
          <span className="text-xs font-semibold text-cyan-400 bg-cyan-400/10 px-2 py-1 rounded-md border border-cyan-400/20 inline-block">
            #{info.getValue() ?? 0}
          </span>
        ),
      }),
      columnHelper.accessor('image', {
        header: t('Image'),
        cell: (info) => {
          const url = info.getValue()
          return url ? (
            <img src={url} alt="" className="h-10 w-10 object-cover rounded" />
          ) : (
            <span className="text-sm text-muted-foreground">-</span>
          )
        },
      }),
      columnHelper.accessor('slug', {
        header: t('Slug'),
        cell: (info) => (
          <span className="text-sm font-medium text-card-foreground font-mono">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('description', {
        header: t('Description'),
        cell: (info) => (
          <span className="text-sm text-muted-foreground line-clamp-2 max-w-xs">
            {info.getValue() || '-'}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'dates',
        header: t('promotions.validity'),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {[row.original.startDate, row.original.endDate].filter(Boolean).join(' → ') || '-'}
          </span>
        ),
      }),
      columnHelper.accessor('isPublished', {
        header: t('Status'),
        cell: (info) => (
          <span
            className={`px-2 py-1 text-xs rounded-full ${
              info.getValue() ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
            }`}
          >
            {info.getValue() ? t('Published') : t('Draft')}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="text-right block">{t('Actions')}</span>,
        cell: ({ row }) => (
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => openEdit(row.original)}
              className="text-primary hover:text-primary/80"
              title={t('Edit')}
            >
              <EditIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => openDelete(row.original)}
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

  return (
    <>
      <ModuleSection
        title={t('promotions.items')}
        description={t('promotions.itemsDescription')}
        actions={
          <button
            type="button"
            onClick={openCreate}
            disabled={!selectedSiteId || !languageCode}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <PlusIcon className="w-5 h-5" />
            {t('promotions.addItem')}
          </button>
        }
      >
        {isLoading ? (
          <p className="text-muted-foreground">{t('Loading...')}</p>
        ) : error ? (
          <p className="text-red-500">{t('Could not load the content')}</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id} className="border-b border-border">
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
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
                  {table.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length}
                        className="px-4 py-8 text-center text-muted-foreground"
                      >
                        {t('promotions.noItems')}
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr key={row.id} className="hover:bg-secondary/50">
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-4 py-3">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {data?.pagination && data.pagination.pageCount > 1 && (
              <Pagination
                currentPage={page}
                pageSize={pageSize}
                pageCount={data.pagination.pageCount}
                totalItems={data.pagination.total}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size)
                  setPage(1)
                }}
              />
            )}
          </>
        )}
      </ModuleSection>

      {isCreateOpen && (
        <ItemEditorModal
          title={t('promotions.createItem')}
          form={form}
          setForm={setForm}
          onSubmit={handleCreate}
          onClose={() => setIsCreateOpen(false)}
          isSubmitting={createMutation.isPending}
          submitLabel={t('Create')}
          onOpenMedia={setMediaTarget}
        />
      )}

      {isEditOpen && selected && (
        <ItemEditorModal
          title={t('promotions.editItem')}
          form={form}
          setForm={setForm}
          onSubmit={handleEdit}
          itemKey={selected.id}
          onClose={() => {
            setIsEditOpen(false)
            setSelected(null)
          }}
          isSubmitting={updateMutation.isPending}
          submitLabel={t('Save changes')}
          onOpenMedia={setMediaTarget}
        />
      )}

      {isDeleteOpen && selected && (
        <Modal title={t('promotions.deleteItem')} onClose={() => setIsDeleteOpen(false)}>
          <div className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              {t('promotions.deleteConfirm', { slug: selected.slug })}
            </p>
            <DeleteEverywhereNotice type="promotion" itemKey={selected.id} />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80"
              >
                {t('Cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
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
        isOpen={!!mediaTarget}
        onClose={() => setMediaTarget(null)}
        onSelect={handleMediaSelect}
        title={t('Select Image')}
      />
    </>
  )
}

function ItemEditorModal({
  title,
  form,
  setForm,
  onSubmit,
  itemKey,
  onClose,
  isSubmitting,
  submitLabel,
  onOpenMedia,
}: {
  title: string
  form: ItemFormData
  setForm: Dispatch<SetStateAction<ItemFormData>>
  onSubmit: (e: FormEvent) => void
  itemKey?: string
  onClose: () => void
  isSubmitting: boolean
  submitLabel: string
  onOpenMedia: (target: MediaTarget) => void
}) {
  const { t } = useTranslation()

  const setDetail = (patch: Partial<PromotionDetail>) =>
    setForm((prev) => ({ ...prev, detail: { ...prev.detail, ...patch } }))

  const setHero = <K extends keyof PromotionDetail['hero']>(
    field: K,
    value: PromotionDetail['hero'][K]
  ) =>
    setForm((prev) => ({
      ...prev,
      detail: { ...prev.detail, hero: { ...prev.detail.hero, [field]: value } },
    }))

  return (
    <Modal title={title} onClose={onClose} maxWidth="max-w-4xl" scrollBody>
      <form onSubmit={onSubmit} className="p-6 space-y-5">
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
          {t('promotions.listingHeroHelp')}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label={t('Slug')}
            value={form.slug}
            onChange={(v) => setForm((prev) => ({ ...prev, slug: v }))}
            required
          />
          <TextField
            label={t('promotions.sortOrder')}
            value={String(form.sortOrder)}
            onChange={(v) => setForm((prev) => ({ ...prev, sortOrder: Number(v) || 0 }))}
            type="number"
          />
          <div className="md:col-span-2">
            <TextField
              label={t('Description')}
              value={form.description}
              onChange={(v) => setForm((prev) => ({ ...prev, description: v }))}
              textarea
            />
          </div>
          <ImagePickerControl
            label={t('Card image')}
            previewUrl={form.image}
            onSelect={() => onOpenMedia({ kind: 'itemImage' })}
            onClear={() => setForm((prev) => ({ ...prev, image: '' }))}
          />
          <TextField
            label={t('promotions.termsUrl')}
            value={form.termsUrl}
            onChange={(v) => setForm((prev) => ({ ...prev, termsUrl: v }))}
          />
          <TextField
            label={t('promotions.startDate')}
            value={form.startDate}
            onChange={(v) => setForm((prev) => ({ ...prev, startDate: v }))}
            type="date"
          />
          <TextField
            label={t('promotions.endDate')}
            value={form.endDate}
            onChange={(v) => setForm((prev) => ({ ...prev, endDate: v }))}
            type="date"
          />
          <label className="flex items-center gap-2 text-sm text-card-foreground md:col-span-2">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm((prev) => ({ ...prev, isPublished: e.target.checked }))}
              className="w-4 h-4 text-primary border-border rounded focus:ring-2 focus:ring-primary"
            />
            {t('Published')}
          </label>
        </div>

        <div>
          <p className="text-sm font-medium text-card-foreground mb-2">{t('promotions.urls')}</p>
          <StringRepeaterField
            items={form.urls}
            onChange={(urls) => setForm((prev) => ({ ...prev, urls }))}
            addLabel={t('promotions.addUrl')}
            placeholder="https://"
          />
        </div>

        <CollapsibleSection title={t('promotions.detailHero')} defaultOpen>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Title')}
              value={form.detail.hero.title}
              onChange={(v) => setHero('title', v)}
            />
            <TextField
              label={t('Subtitle')}
              value={form.detail.hero.subtitle}
              onChange={(v) => setHero('subtitle', v)}
            />
            <div className="md:col-span-2">
              <TextField
                label={t('Description')}
                value={form.detail.hero.description}
                onChange={(v) => setHero('description', v)}
                textarea
              />
            </div>
            <TextField
              label={t('Button Text')}
              value={form.detail.hero.buttonText}
              onChange={(v) => setHero('buttonText', v)}
            />
            <TextField
              label={t('Button URL')}
              value={form.detail.hero.buttonUrl}
              onChange={(v) => setHero('buttonUrl', v)}
            />
            <ImagePickerControl
              label={t('promotions.backgroundImage')}
              previewUrl={form.detail.hero.backgroundImage}
              onSelect={() => onOpenMedia({ kind: 'detailHero', field: 'backgroundImage' })}
              onClear={() => setHero('backgroundImage', '')}
            />
            <ImagePickerControl
              label={t('promotions.backgroundImageMobile')}
              previewUrl={form.detail.hero.backgroundImageMobile}
              onSelect={() => onOpenMedia({ kind: 'detailHero', field: 'backgroundImageMobile' })}
              onClear={() => setHero('backgroundImageMobile', '')}
            />
            <ImagePickerControl
              label={t('Image')}
              previewUrl={form.detail.hero.image}
              onSelect={() => onOpenMedia({ kind: 'detailHero', field: 'image' })}
              onClear={() => setHero('image', '')}
            />
            <ImagePickerControl
              label={t('promotions.imageMobile')}
              previewUrl={form.detail.hero.imageMobile}
              onSelect={() => onOpenMedia({ kind: 'detailHero', field: 'imageMobile' })}
              onClear={() => setHero('imageMobile', '')}
            />
          </div>
        </CollapsibleSection>

        <CollapsibleSection title={t('promotions.detailAbout')}>
          <TextField
            label={t('Title')}
            value={form.detail.about.title}
            onChange={(v) =>
              setDetail({ about: { ...form.detail.about, title: v } })
            }
          />
          <div>
            <p className="text-sm font-medium text-card-foreground mb-2">
              {t('promotions.aboutParagraphs')}
            </p>
            <StringRepeaterField
              items={form.detail.about.content}
              onChange={(content) => setDetail({ about: { ...form.detail.about, content } })}
              addLabel={t('promotions.addParagraph')}
            />
          </div>
        </CollapsibleSection>

        <CollapsibleSection title={t('promotions.detailSteps')}>
          <TextField
            label={t('Title')}
            value={form.detail.steps.title}
            onChange={(v) => setDetail({ steps: { ...form.detail.steps, title: v } })}
          />
          <RepeaterField<PromotionDetailStepItem & { key: string }>
            items={form.detail.steps.items.map((item, index) => ({
              ...item,
              key: `step-${index}`,
            }))}
            onAdd={() =>
              setDetail({
                steps: {
                  ...form.detail.steps,
                  items: [...form.detail.steps.items, { title: '', description: '' }],
                },
              })
            }
            onRemove={(index) =>
              setDetail({
                steps: {
                  ...form.detail.steps,
                  items: form.detail.steps.items.filter((_, i) => i !== index),
                },
              })
            }
            onMove={(index, direction) => {
              const target = index + direction
              if (target < 0 || target >= form.detail.steps.items.length) return
              const items = [...form.detail.steps.items]
              const [moved] = items.splice(index, 1)
              items.splice(target, 0, moved)
              setDetail({ steps: { ...form.detail.steps, items } })
            }}
            getKey={(item) => item.key}
            addLabel={t('promotions.addStep')}
            itemLabel={(_, index) => `${t('promotions.step')} ${index + 1}`}
            emptyMessage={t('promotions.noSteps')}
            renderItem={(item, index) => (
              <div className="grid grid-cols-1 gap-3">
                <TextField
                  label={t('Title')}
                  value={item.title}
                  onChange={(v) => {
                    const items = form.detail.steps.items.map((step, i) =>
                      i === index ? { ...step, title: v } : step
                    )
                    setDetail({ steps: { ...form.detail.steps, items } })
                  }}
                />
                <TextField
                  label={t('Description')}
                  value={item.description}
                  onChange={(v) => {
                    const items = form.detail.steps.items.map((step, i) =>
                      i === index ? { ...step, description: v } : step
                    )
                    setDetail({ steps: { ...form.detail.steps, items } })
                  }}
                  textarea
                />
              </div>
            )}
          />
        </CollapsibleSection>

        <CollapsibleSection title={t('promotions.detailPrizes')}>
          <TextField
            label={t('Title')}
            value={form.detail.prizes.title}
            onChange={(v) => setDetail({ prizes: { ...form.detail.prizes, title: v } })}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Button Text')}
              value={form.detail.prizes.buttonText}
              onChange={(v) => setDetail({ prizes: { ...form.detail.prizes, buttonText: v } })}
            />
            <TextField
              label={t('Button URL')}
              value={form.detail.prizes.buttonUrl}
              onChange={(v) => setDetail({ prizes: { ...form.detail.prizes, buttonUrl: v } })}
            />
          </div>
          <RepeaterField<PromotionDetailPrizeItem & { key: string }>
            items={form.detail.prizes.items.map((item, index) => ({
              ...item,
              key: `prize-${index}`,
            }))}
            onAdd={() =>
              setDetail({
                prizes: {
                  ...form.detail.prizes,
                  items: [...form.detail.prizes.items, { title: '' }],
                },
              })
            }
            onRemove={(index) =>
              setDetail({
                prizes: {
                  ...form.detail.prizes,
                  items: form.detail.prizes.items.filter((_, i) => i !== index),
                },
              })
            }
            onMove={(index, direction) => {
              const target = index + direction
              if (target < 0 || target >= form.detail.prizes.items.length) return
              const items = [...form.detail.prizes.items]
              const [moved] = items.splice(index, 1)
              items.splice(target, 0, moved)
              setDetail({ prizes: { ...form.detail.prizes, items } })
            }}
            getKey={(item) => item.key}
            addLabel={t('promotions.addPrize')}
            itemLabel={(_, index) => `${t('promotions.prize')} ${index + 1}`}
            emptyMessage={t('promotions.noPrizes')}
            renderItem={(item, index) => (
              <TextField
                label={t('Title')}
                value={item.title}
                onChange={(v) => {
                  const items = form.detail.prizes.items.map((prize, i) =>
                    i === index ? { ...prize, title: v } : prize
                  )
                  setDetail({ prizes: { ...form.detail.prizes, items } })
                }}
              />
            )}
          />
        </CollapsibleSection>

        <CollapsibleSection title={t('promotions.detailTerms')}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('Title')}
              value={form.detail.terms.title}
              onChange={(v) => setDetail({ terms: { ...form.detail.terms, title: v } })}
            />
            <TextField
              label={t('Button Text')}
              value={form.detail.terms.buttonText}
              onChange={(v) => setDetail({ terms: { ...form.detail.terms, buttonText: v } })}
            />
            <div className="md:col-span-2">
              <TextField
                label={t('Description')}
                value={form.detail.terms.description}
                onChange={(v) => setDetail({ terms: { ...form.detail.terms, description: v } })}
                textarea
              />
            </div>
            <TextField
              label={t('URL')}
              value={form.detail.terms.url}
              onChange={(v) => setDetail({ terms: { ...form.detail.terms, url: v } })}
            />
          </div>
        </CollapsibleSection>

        <CollapsibleSection title={t('promotions.detailFaqs')}>
          <TextField
            label={t('Title')}
            value={form.detail.faqs.title}
            onChange={(v) => setDetail({ faqs: { ...form.detail.faqs, title: v } })}
          />
          <RepeaterField<PromotionDetailFaqItem & { key: string }>
            items={form.detail.faqs.items.map((item, index) => ({
              ...item,
              key: `faq-${index}`,
            }))}
            onAdd={() =>
              setDetail({
                faqs: {
                  ...form.detail.faqs,
                  items: [...form.detail.faqs.items, { q: '', a: '', title: '' }],
                },
              })
            }
            onRemove={(index) =>
              setDetail({
                faqs: {
                  ...form.detail.faqs,
                  items: form.detail.faqs.items.filter((_, i) => i !== index),
                },
              })
            }
            onMove={(index, direction) => {
              const target = index + direction
              if (target < 0 || target >= form.detail.faqs.items.length) return
              const items = [...form.detail.faqs.items]
              const [moved] = items.splice(index, 1)
              items.splice(target, 0, moved)
              setDetail({ faqs: { ...form.detail.faqs, items } })
            }}
            getKey={(item) => item.key}
            addLabel={t('promotions.addFaq')}
            itemLabel={(_, index) => `FAQ ${index + 1}`}
            emptyMessage={t('promotions.noFaqs')}
            renderItem={(item, index) => (
              <div className="grid grid-cols-1 gap-3">
                <TextField
                  label={t('Question')}
                  value={item.q ?? ''}
                  onChange={(v) => {
                    const items = form.detail.faqs.items.map((faq, i) =>
                      i === index ? { ...faq, q: v } : faq
                    )
                    setDetail({ faqs: { ...form.detail.faqs, items } })
                  }}
                />
                <TextField
                  label={t('Answer')}
                  value={item.a ?? ''}
                  onChange={(v) => {
                    const items = form.detail.faqs.items.map((faq, i) =>
                      i === index ? { ...faq, a: v } : faq
                    )
                    setDetail({ faqs: { ...form.detail.faqs, items } })
                  }}
                  textarea
                />
              </div>
            )}
          />
        </CollapsibleSection>

        <DeployTargets type="promotion" itemKey={itemKey} onRestored={onClose} />
        <div className="flex justify-end gap-3 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-secondary text-foreground rounded-lg hover:bg-secondary/80"
          >
            {t('Cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !form.slug.trim()}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? t('Saving...') : <SaveLabel type="promotion" itemKey={itemKey} fallback={submitLabel} />}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Promotions() {
  const { t } = useTranslation()

  return (
    <ModulePage
      title={t('promotions.title')}
      description={t('promotions.description')}
      tabs={[
        { key: 'shared', label: t('promotions.sharedUi'), content: <SharedUiForm /> },
        { key: 'items', label: t('promotions.items'), content: <ItemsList /> },
      ]}
    />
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

function PhotoIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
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
