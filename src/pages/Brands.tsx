import { useState } from 'react'
import { keepPreviousData } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { DeleteEverywhereNotice, DeployTargets, SaveLabel } from '@/components/content-deploy'
import type { BrandResponse, BrandLanguageRequest } from '@/actions/brands'
import MediaField from '@/components/MediaField'
import { languageLabel } from '@/lib/contentLanguage'
import { useCreateBrand, useUpdateBrand, useDeleteBrand } from '@/mutations/brands'
import { useBrands } from '@/queries/brands'
import { useLanguages } from '@/queries/languages'
import { Button } from '@/shared/components/atoms/button'
import { EditIcon, PlusIcon, TrashIcon } from '@/shared/components/atoms/icons'
import { Input } from '@/shared/components/atoms/input'
import { NativeSelect } from '@/shared/components/atoms/native_select'
import { ColorInput } from '@/shared/components/molecules/color_input'
import { RowActions } from '@/shared/components/molecules/row_actions'
import { ConfirmModal } from '@/shared/components/organisms/confirm_modal'
import { DataTable, NameCell, TableSearch, type Column } from '@/shared/components/organisms/data_table'
import { Modal } from '@/shared/components/organisms/modal'
import { ListPage } from '@/shared/components/templates/list_page'
import { useTableState } from '@/shared/hooks'

interface BrandFormData {
  name: string
  slug: string
  logoUrl: string
  background: string
  brandLanguages: BrandLanguageRequest[]
}

const initialFormData: BrandFormData = {
  name: '',
  slug: '',
  logoUrl: '',
  background: '',
  brandLanguages: [],
}

export default function Brands() {
  const { t, i18n } = useTranslation()
  const table = useTableState()
  const search = table.get('q')
  const [dialog, setDialog] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [selectedBrand, setSelectedBrand] = useState<BrandResponse | null>(null)
  const [formData, setFormData] = useState<BrandFormData>(initialFormData)

  const { data, isFetching, error, refetch } = useBrands(
    { page: table.page, pageSize: table.pageSize, name: search || undefined },
    { placeholderData: keepPreviousData },
  )
  const { data: languagesData } = useLanguages({ page: 1, pageSize: 100, isActive: true })
  const createMutation = useCreateBrand()
  const updateMutation = useUpdateBrand()
  const deleteMutation = useDeleteBrand()

  const closeDialog = () => {
    setDialog(null)
    setSelectedBrand(null)
    setFormData(initialFormData)
  }

  const openEdit = (brand: BrandResponse) => {
    setSelectedBrand(brand)
    setFormData({
      name: brand.name,
      slug: brand.slug,
      logoUrl: brand.logoUrl || '',
      background: brand.background || '',
      brandLanguages: brand.brandLanguages?.map((bl) => ({
        id: bl.id,
        name: bl.name,
        link: bl.link || '',
        logoUrl: bl.logoUrl || '',
        caption: bl.caption || '',
        code: bl.code,
      })) || [],
    })
    setDialog('edit')
  }

  const openDelete = (brand: BrandResponse) => {
    setSelectedBrand(brand)
    setDialog('delete')
  }

  const columns: Column<BrandResponse>[] = [
    {
      key: 'name',
      header: t("Name"),
      render: (brand) => <NameCell title={brand.name} detail={brand.slug} />,
    },
    {
      key: 'logoUrl',
      header: t("Logo"),
      render: (brand) =>
        brand.logoUrl ? (
          <img src={brand.logoUrl} alt="" className="size-9 rounded-md object-contain" />
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'brandLanguages',
      header: t("Languages"),
      render: (brand) => `${brand.brandLanguages?.length || 0} ${t("language(s)")}`,
    },
    {
      key: 'createdAt',
      header: t("Created At"),
      render: (brand) => new Date(brand.createdAt).toLocaleDateString(i18n.language),
    },
    {
      key: 'actions',
      header: t("Actions"),
      align: 'right',
      render: (brand) => (
        <RowActions
          actions={[
            { label: t("Edit"), icon: <EditIcon />, onClick: () => openEdit(brand) },
            { label: t("Delete"), icon: <TrashIcon />, onClick: () => openDelete(brand), danger: true },
          ]}
        />
      ),
    },
  ]

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createMutation.mutateAsync({
        name: formData.name,
        slug: formData.slug,
        logoUrl: formData.logoUrl || undefined,
        background: formData.background || undefined,
        brandLanguages: formData.brandLanguages.length > 0 ? formData.brandLanguages : undefined,
      })
      closeDialog()
    } catch (err) {
      console.error('Failed to create brand:', err)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedBrand) return
    try {
      await updateMutation.mutateAsync({
        id: selectedBrand.id,
        data: {
          name: formData.name,
          slug: formData.slug,
          logoUrl: formData.logoUrl || undefined,
          background: formData.background || undefined,
          brandLanguages: formData.brandLanguages,
        },
      })
      closeDialog()
    } catch (err) {
      console.error('Failed to update brand:', err)
    }
  }

  const handleDelete = async () => {
    if (!selectedBrand) return
    try {
      await deleteMutation.mutateAsync(selectedBrand.id)
      closeDialog()
    } catch (err) {
      console.error('Failed to delete brand:', err)
    }
  }

  const addBrandLanguage = () => {
    setFormData((prev) => ({
      ...prev,
      brandLanguages: [
        ...prev.brandLanguages,
        { name: '', link: '', logoUrl: '', caption: '', code: '' },
      ],
    }))
  }

  const removeBrandLanguage = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      brandLanguages: prev.brandLanguages.filter((_, i) => i !== index),
    }))
  }

  const updateBrandLanguage = (index: number, field: keyof BrandLanguageRequest, value: string) => {
    setFormData((prev) => ({
      ...prev,
      brandLanguages: prev.brandLanguages.map((bl, i) =>
        i === index ? { ...bl, [field]: value } : bl
      ),
    }))
  }

  const getAvailableLanguages = (currentCode?: string) => {
    if (!languagesData?.data) return []
    const usedCodes = formData.brandLanguages
      .map((bl) => bl.code)
      .filter((code) => code && code !== currentCode)
    return languagesData.data.filter((lang) => !usedCodes.includes(lang.code))
  }

  const isEdit = dialog === 'edit'

  return (
    <ListPage
      title={t('nav.brands')}
      description={
        <>
          {t("Manage your brands and their translations")}
          <br />
          {t("Logo, name, color and website are edited here. Hero and chip images are edited in Home, under Brands.")}
        </>
      }
      actions={
        <Button iconLeft={<PlusIcon />} onClick={() => setDialog('create')}>
          {t("Create Brand")}
        </Button>
      }
    >
      <DataTable
        tableId="brands"
        columns={columns}
        data={data?.data ?? []}
        keyExtractor={(brand) => brand.id}
        loading={isFetching}
        error={error ? t("Failed to load brands") : undefined}
        onRetry={refetch}
        onRefresh={refetch}
        emptyMessage={t("No brands found")}
        toolbar={
          <TableSearch value={search} onSearch={(q) => table.set({ q })} placeholder={t("Search brands...")} />
        }
        searching={!!search}
        onReset={() => table.reset(['q'])}
        totalItems={data?.pagination.total}
        {...table.tableProps}
      />

      {(dialog === 'create' || isEdit) && (
        <Modal
          title={isEdit ? t("Edit Brand") : t("Create Brand")}
          size="lg"
          onClose={closeDialog}
          onSubmit={isEdit ? handleEdit : handleCreate}
          footer={
            <>
              <Button variant="ghost" onClick={closeDialog}>{t("Cancel")}</Button>
              <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
                <SaveLabel type="brand" itemKey={isEdit ? selectedBrand?.id : undefined} fallback={isEdit ? t("Update") : t("Create")} />
              </Button>
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t("Brand Name *")}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              maxLength={100}
              placeholder={t("Enter brand name")}
            />
            <Input
              label={t("Slug *")}
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              required
              maxLength={100}
              placeholder="brand-slug"
            />
            <MediaField
              label={t("Logo")}
              value={formData.logoUrl}
              onChange={(logoUrl) => setFormData((prev) => ({ ...prev, logoUrl }))}
              pickerTitle={t("Select Brand Logo")}
            />
            <ColorInput
              label={t("Background Color")}
              value={formData.background}
              onChange={(background) => setFormData((prev) => ({ ...prev, background }))}
              clearLabel={t("Clear background color")}
            />
          </div>

          <div className="flex flex-col gap-4 border-t border-border pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{t("Brand Languages")}</h3>
              <Button variant="soft" size="sm" iconLeft={<PlusIcon />} onClick={addBrandLanguage}>
                {t("Add Language")}
              </Button>
            </div>
            {formData.brandLanguages.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                {t("No languages added. Click \"Add Language\" to add translations.")}
              </p>
            )}
            {formData.brandLanguages.map((brandLanguage, index) => (
              <BrandLanguageForm
                key={brandLanguage.id || index}
                brandLanguage={brandLanguage}
                index={index}
                languages={getAvailableLanguages(brandLanguage.code)}
                onUpdate={updateBrandLanguage}
                onRemove={removeBrandLanguage}
              />
            ))}
          </div>

          <DeployTargets type="brand" itemKey={isEdit ? selectedBrand?.id : undefined} onRestored={closeDialog} />
        </Modal>
      )}

      <ConfirmModal
        open={dialog === 'delete'}
        onClose={closeDialog}
        onConfirm={handleDelete}
        loading={deleteMutation.isPending}
        title={t("Delete Brand")}
        description={
          <>
            {t("Are you sure you want to delete the brand \"")}<strong>{selectedBrand?.name}</strong>{t("\"? This will also delete all associated brand languages. This action cannot be undone.")}
            <DeleteEverywhereNotice type="brand" itemKey={selectedBrand?.id} />
          </>
        }
        confirmLabel={t("Delete")}
        cancelLabel={t("Cancel")}
      />
    </ListPage>
  )
}

interface BrandLanguageFormProps {
  brandLanguage: BrandLanguageRequest
  index: number
  /** Its own language plus the ones no other entry uses. */
  languages: { code: string; name: string; nativeName: string }[]
  onUpdate: (index: number, field: keyof BrandLanguageRequest, value: string) => void
  onRemove: (index: number) => void
}

function BrandLanguageForm({ brandLanguage, index, languages, onUpdate, onRemove }: BrandLanguageFormProps) {
  const { t } = useTranslation()

  return (
    <fieldset className="rounded-xl border border-border p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold">{t("Language #")}{index + 1}</span>
        <RowActions
          actions={[{ label: t("Remove language"), icon: <TrashIcon />, onClick: () => onRemove(index), danger: true }]}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NativeSelect
          label={t("Language *")}
          value={brandLanguage.code}
          onChange={(e) => onUpdate(index, 'code', e.target.value)}
          required
        >
          <option value="">{t("Select language")}</option>
          {languages.map((language) => (
            <option key={language.code} value={language.code}>{languageLabel(language, t)}</option>
          ))}
        </NativeSelect>
        <Input
          label={t("Name *")}
          value={brandLanguage.name}
          onChange={(e) => onUpdate(index, 'name', e.target.value)}
          required
          maxLength={100}
          placeholder={t("Localized brand name")}
        />
        <Input
          label={t("Link")}
          type="url"
          value={brandLanguage.link || ''}
          onChange={(e) => onUpdate(index, 'link', e.target.value)}
          maxLength={255}
          placeholder="https://example.com"
        />
        <MediaField
          label={t("Logo")}
          value={brandLanguage.logoUrl || ''}
          onChange={(url) => onUpdate(index, 'logoUrl', url)}
          pickerTitle={t("Select Language Logo")}
          compact
        />
        <div className="sm:col-span-2">
          <Input
            label={t("Caption")}
            value={brandLanguage.caption || ''}
            onChange={(e) => onUpdate(index, 'caption', e.target.value)}
            maxLength={255}
            placeholder={t("Brand caption or tagline")}
          />
        </div>
      </div>
    </fieldset>
  )
}
