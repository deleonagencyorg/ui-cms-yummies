import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import ModulePage from '@/components/ModulePage'
import SectionTextsForm from '@/components/SectionTextsForm'
import SectionListEditor, { type SectionListField } from '@/components/SectionListEditor'
import RelationPicker from '@/components/RelationPicker'
import { useSiteModules } from '@/lib/siteModules'
import { API_ENDPOINTS } from '@/constants/api'
import { HOME_SECTION_OPTIONS, HOME_TEXT_GROUPS } from '@/constants/siteSections'
import { CappyBackToSchoolForm, CappyGamesForm } from '@/components/CappyHomeContent'

const HOME_VIDEO_FIELDS: SectionListField[] = [
  { name: 'title', label: 'Title', required: true },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'videoId', label: 'Video', type: 'video', help: 'Video file from the media library.' },
  { name: 'imageId', label: 'Cover image', type: 'image', help: 'Image shown before the video plays.' },
]

const DELIVERY_APP_FIELDS: SectionListField[] = [
  { name: 'name', label: 'Name', required: true, placeholder: 'Pedidos Ya' },
  { name: 'url', label: 'Link', placeholder: 'https://' },
  { name: 'iconId', label: 'Logo', type: 'image' },
]

const NEW_PRODUCT_CHIP_FIELDS: SectionListField[] = [
  { name: 'imageId', label: 'Chip image', type: 'image', required: true, help: 'Floating chip shown around the new products carousel.' },
]

const BRAND_MARKETING_FIELDS: SectionListField[] = [
  { name: 'brandSlug', label: 'Brand', type: 'brand', required: true, help: 'The brand is edited in Brands. These images are only the marketing artwork.' },
  { name: 'imageId', label: 'Hero image (desktop)', type: 'image', required: true },
  { name: 'mobileImageId', label: 'Hero image (mobile)', type: 'image' },
  { name: 'imageChip1Id', label: 'Chip 1', type: 'image', required: true, help: 'Main floating chip used on Home and Brands.' },
  { name: 'imageChip2Id', label: 'Chip 2', type: 'image' },
  { name: 'imageChip3Id', label: 'Chip 3', type: 'image' },
  { name: 'imageChip4Id', label: 'Chip 4', type: 'image' },
  { name: 'imageProductPreviewId', label: 'Product preview fallback', type: 'image', help: 'Shown on Brands when the brand has no products yet.' },
]

export default function HomeContent() {
  const { t } = useTranslation()
  const { selectedSite } = useSiteModules()
  const sections = (selectedSite?.homeSections ?? []).filter((id) => HOME_SECTION_OPTIONS.some((option) => option.key === id))
  const isSnacksyummies = selectedSite?.template === 'snacksyummies'

  const placeCatalogHost = sections.includes('delivery') ? 'delivery' : sections.includes('whereToBuy') ? 'whereToBuy' : null
  const placePicker = (section: 'home.delivery' | 'home.whereToBuy') => (
    <RelationPicker
      title={t("Shown in this block")}
      description={t("Choose stores already saved in the catalog. The name, link and logo stay on that record.")}
      section={section}
      collection="delivery_apps"
    />
  )
  const placeCatalog = (
    <SectionListEditor
      title={t("Stores and apps")}
      description={t("Create each store once. Home blocks only choose which ones to show.")}
      endpoint={API_ENDPOINTS.SECTION_LISTS.DELIVERY_APPS}
      section="catalog"
      fields={DELIVERY_APP_FIELDS}
      itemLabel="Store"
      addLabel="Add store"
      emptyMessage="There are no stores yet."
      itemTitle={(item) => item.name}
    />
  )

  const extras: Record<string, ReactNode> = {
    products: (
      <RelationPicker
        title={t("Products in this block")}
        description={t("Pick products from this site and language. Edit the product itself in Products.")}
        section="home.products"
        collection="products"
        editPath="/products"
        editLabel="Edit products"
      />
    ),
    recipes: (
      <RelationPicker
        title={t("Recipes in this block")}
        description={t("Pick recipes from this site and language. Edit the recipe itself in Recipes.")}
        section="home.recipes"
        collection="recipes"
        editPath="/recipes"
        editLabel="Edit recipes"
      />
    ),
    videos: (
      <SectionListEditor
        title={t("Videos")}
        description={t("Videos shown in the carousel, in this order.")}
        endpoint={API_ENDPOINTS.SECTION_LISTS.HOME_VIDEOS}
        fields={HOME_VIDEO_FIELDS}
        itemLabel="Video"
        addLabel="Add video"
        emptyMessage="There are no videos yet."
        itemTitle={(item) => item.title}
      />
    ),
    delivery: (
      <>
        {placeCatalogHost === 'delivery' ? placeCatalog : null}
        {placePicker('home.delivery')}
      </>
    ),
    whereToBuy: (
      <>
        {placeCatalogHost === 'whereToBuy' ? placeCatalog : null}
        {placePicker('home.whereToBuy')}
      </>
    ),
    newProducts: (
      <>
        <RelationPicker
          title={t("Products in this block")}
          description={t("Pick the products to feature. Leave it empty to keep showing products marked as New.")}
          section="home.newProducts"
          collection="products"
          editPath="/products"
          editLabel="Edit products"
        />
        {isSnacksyummies ? (
          <SectionListEditor
            title={t("Floating chips")}
            description={t("Decorative chips around the new products carousel, in this order.")}
            endpoint={API_ENDPOINTS.SECTION_LISTS.NEW_PRODUCT_CHIPS}
            fields={NEW_PRODUCT_CHIP_FIELDS}
            itemLabel="Chip"
            addLabel="Add chip"
            emptyMessage="There are no floating chips yet."
            itemTitle={() => ''}
          />
        ) : null}
      </>
    ),
    brands: (
      <>
        <RelationPicker
          title={t("Brands in this block")}
          description={t("Pick brands and set their order. Name and logo stay in Brands.")}
          section="home.brands"
          collection="brands"
          editPath="/brands"
          editLabel="Edit brands"
        />
        {isSnacksyummies ? (
          <SectionListEditor
            title={t("Brand marketing images")}
            description={t("Artwork for each brand. Choose the brand from the list; do not type its slug.")}
            endpoint={API_ENDPOINTS.SECTION_LISTS.BRAND_MARKETING_VISUALS}
            fields={BRAND_MARKETING_FIELDS}
            itemLabel="Brand"
            addLabel="Add brand visuals"
            emptyMessage="There are no brand marketing images yet."
            itemTitle={(item) => item.brandSlug}
          />
        ) : null}
      </>
    ),
    games: <CappyGamesForm />,
    backToSchool: <CappyBackToSchoolForm />,
    gallery: (
      <p className="text-sm text-muted-foreground rounded-lg border border-border bg-card p-4">
        {t("The images of this block are managed in")}{' '}
        <Link to="/gallery" className="text-primary font-medium hover:underline">{t('nav.gallery')}</Link>.
      </p>
    ),
    social: (
      <p className="text-sm text-muted-foreground rounded-lg border border-border bg-card p-4">
        {t("The Instagram posts of this block are managed in")}{' '}
        <Link to="/descubrenos" className="text-primary font-medium hover:underline">{t('nav.descubrenos')}</Link>.
      </p>
    ),
  }

  const tabs = sections.map((id) => {
    const group = HOME_TEXT_GROUPS[id]
    return {
      key: id,
      label: t(HOME_SECTION_OPTIONS.find((option) => option.key === id)?.label ?? id),
      content: (
        <div className="space-y-6">
          {group?.fields.length ? (
            <SectionTextsForm title={t(group.title)} description={t(group.description)} fields={group.fields} />
          ) : null}
          {extras[id]}
        </div>
      ),
    }
  })

  return (
    <ModulePage
      title={t("Home page")}
      description={t("Content of the home page sections.")}
      tabs={tabs}
    />
  )
}
