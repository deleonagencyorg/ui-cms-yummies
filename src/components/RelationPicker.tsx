import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DeployTargets, SaveLabel } from '@/components/content-deploy'
import { ModuleSection } from '@/components/ModulePage'
import { useSite } from '@/contexts/SiteContext'
import { useContentLanguage } from '@/lib/contentLanguage'
import { productActions } from '@/actions/products'
import { recipeActions } from '@/actions/recipes'
import { brandActions } from '@/actions/brands'
import { sectionListActions } from '@/actions/section-lists'
import { sectionPickActions } from '@/actions/section-picks'
import { API_ENDPOINTS } from '@/constants/api'

export type RelationCollection = 'products' | 'recipes' | 'brands' | 'delivery_apps'

interface RelationOption {
  id: string
  label: string
}

interface RelationPickerProps {
  title: string
  description: string
  section: string
  collection: RelationCollection
  editPath?: string
  editLabel?: string
}

async function loadOptions(collection: RelationCollection, siteId: string, languageCode: string): Promise<RelationOption[]> {
  if (collection === 'delivery_apps') {
    const response = await sectionListActions.getAll<{ id?: string; name?: string }>(
      API_ENDPOINTS.SECTION_LISTS.DELIVERY_APPS,
      siteId,
      languageCode,
      'catalog',
    )
    return response.data.map((item) => ({ id: String(item.id), label: item.name || '' }))
  }

  if (collection === 'brands') {
    const response = await brandActions.getAll({ page: 1, pageSize: 100 })
    return response.data.map((brand) => ({ id: brand.id, label: brand.name }))
  }

  const loadPage = collection === 'products'
    ? (page: number) => productActions.getAll({ siteId, languageCode, page, pageSize: 100 })
    : (page: number) => recipeActions.getAll({ siteId, languageCode, page, pageSize: 100 })
  const labelOf = collection === 'products'
    ? (item: { name?: string; title?: string }) => item.name || ''
    : (item: { name?: string; title?: string }) => item.title || ''

  const first = await loadPage(1)
  const rows = [...first.data]
  const pageCount = Math.min(first.pagination?.pageCount ?? 1, 5)
  for (let page = 2; page <= pageCount; page++) {
    const next = await loadPage(page)
    rows.push(...next.data)
  }
  return rows.map((item) => ({ id: item.id, label: labelOf(item) }))
}

export function RelationField({
  label,
  help,
  options,
  value,
  onChange,
  emptyMessage,
}: {
  label?: string
  help?: string
  options: RelationOption[]
  value: string[]
  onChange: (ids: string[]) => void
  emptyMessage?: string
}) {
  const { t } = useTranslation()
  const labelFor = (id: string) => options.find((option) => option.id === id)?.label || t("Missing item")
  const available = options.filter((option) => !value.includes(option.id))

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= value.length) return
    const next = [...value]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    onChange(next)
  }

  return (
    <div className="space-y-3">
      {label && <h4 className="text-sm font-semibold text-card-foreground border-b border-border pb-2">{label}</h4>}
      {help && <p className="text-xs text-muted-foreground">{help}</p>}
      {value.length === 0 && (
        <p className="text-sm text-muted-foreground rounded-lg border border-dashed border-border p-4 text-center">
          {emptyMessage ?? t("Nothing selected. The site keeps its current list until you choose items here.")}
        </p>
      )}
      {value.map((id, index) => (
        <div key={id} className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
          <p className="text-sm font-medium text-card-foreground">{labelFor(id)}</p>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="px-2 py-1 text-sm border border-border rounded-lg disabled:opacity-40" title={t("Move up")}>↑</button>
            <button type="button" onClick={() => move(index, 1)} disabled={index === value.length - 1} className="px-2 py-1 text-sm border border-border rounded-lg disabled:opacity-40" title={t("Move down")}>↓</button>
            <button type="button" onClick={() => onChange(value.filter((itemId) => itemId !== id))} className="px-3 py-1 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50">
              {t("Remove")}
            </button>
          </div>
        </div>
      ))}
      <select
        value=""
        onChange={(event) => {
          if (event.target.value) onChange([...value, event.target.value])
        }}
        disabled={available.length === 0}
        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-sm disabled:opacity-50"
      >
        <option value="">{available.length === 0 ? t("No more items to add") : t("Add existing item")}</option>
        {available.map((option) => (
          <option key={option.id} value={option.id}>{option.label}</option>
        ))}
      </select>
    </div>
  )
}

export default function RelationPicker({
  title,
  description,
  section,
  collection,
  editPath,
  editLabel,
}: RelationPickerProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { selectedSiteId } = useSite()
  const languageCode = useContentLanguage()
  const itemKey = selectedSiteId && languageCode ? `${selectedSiteId}/${languageCode}/${section}` : undefined
  const queryKey = ['section-picks', section, selectedSiteId, languageCode]
  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: () => sectionPickActions.getAll(selectedSiteId!, languageCode, section),
    enabled: !!selectedSiteId && !!languageCode,
  })
  const optionsQuery = useQuery({
    queryKey: ['relation-options', collection, selectedSiteId, languageCode],
    queryFn: () => loadOptions(collection, selectedSiteId!, languageCode),
    enabled: !!selectedSiteId && !!languageCode,
  })
  const [itemIds, setItemIds] = useState<string[]>([])
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (data) {
      setItemIds(data.data.map((pick) => pick.itemId))
      setIsDirty(false)
    }
  }, [data])

  const options = optionsQuery.data ?? []

  const update = (next: string[]) => {
    setItemIds(next)
    setIsDirty(true)
  }

  const save = async () => {
    if (!selectedSiteId || !languageCode) return
    setIsSaving(true)
    try {
      const response = await sectionPickActions.replace(selectedSiteId, languageCode, section, collection, itemIds)
      queryClient.setQueryData(queryKey, response)
      setItemIds(response.data.map((pick) => pick.itemId))
      setIsDirty(false)
      toast.success(t("Changes saved"))
    } catch (err) {
      const message = (err as { response?: { data?: { error?: string } } }).response?.data?.error
      toast.error(message || t("Could not save the changes"))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ModuleSection
      title={title}
      description={description}
      actions={
        <div className="flex items-center gap-3">
          {isDirty && <span className="text-xs text-amber-600">{t("Unsaved changes")}</span>}
          <button
            type="button"
            onClick={() => void save()}
            disabled={isSaving || !isDirty}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? t("Saving...") : <SaveLabel type="section_picks" itemKey={itemKey} fallback={t("Save changes")} />}
          </button>
        </div>
      }
    >
      {isLoading || optionsQuery.isLoading ? (
        <p className="text-muted-foreground">{t("Loading...")}</p>
      ) : error || optionsQuery.error ? (
        <p className="text-red-500">{t("Could not load the content")}</p>
      ) : (
        <div className="space-y-3">
          <DeployTargets type="section_picks" itemKey={itemKey} saving={isSaving} />
          <RelationField options={options} value={itemIds} onChange={update} />
          {editPath && editLabel && (
            <p className="text-xs text-muted-foreground">
              <Link to={editPath} className="text-primary font-medium hover:underline">{t(editLabel)}</Link>
            </p>
          )}
        </div>
      )}
    </ModuleSection>
  )
}
