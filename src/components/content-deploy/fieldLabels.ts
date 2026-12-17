import type { TFunction } from 'i18next'

/**
 * Names for people of the columns and tables that a version holds. The API
 * compares what is stored, so it answers with database names; the forms show
 * these labels for the same fields.
 */

/** Main table of each content type. */
const TYPE_TABLE: Record<string, string> = {
  page: 'pages',
  product: 'products',
  recipe: 'recipes',
  news: 'news',
  brand: 'brands',
  promotion: 'promotions',
  promotion_page: 'promotion_page_configs',
  navigation: 'navigation_configs',
  footer: 'footer_configs',
  contact: 'contact_configs',
  health: 'health_configs',
  descubrenos: 'descubrenos',
  franchise: 'franchise_configs',
  gallery_image: 'gallery_images',
  modal: 'modals',
  social_media: 'social_media_links',
  top_message: 'top_messages',
  product_category: 'product_categories',
  site_text: 'site_texts',
  site_settings: 'sites',
  home_videos: 'home_videos',
  footer_links: 'footer_links',
  health_icons: 'health_icons',
  about_timeline: 'about_timeline_items',
  new_product_chips: 'new_product_chips',
  brand_marketing: 'brand_marketing_visuals',
  delivery_apps: 'delivery_apps',
  section_picks: 'section_picks',
}

const TABLES: Record<string, string> = {
  page_banners: 'Banners',
  recipe_brands: 'Related Brands',
  recipe_products: 'Related Products',
  news_brands: 'Related Brands',
  brand_languages: 'Languages',
  menu_items: 'Menu items',
  contact_offices: 'Offices',
  health_videos: 'Videos',
  instagram_posts: 'Instagram posts',
  franchise_why_invest_slides: '"Why invest" slides',
  franchise_gallery_images: 'Gallery images',
  franchise_steps: 'Steps',
  franchise_nav_items: 'Menu items',
  home_videos: 'Videos',
  footer_links: 'Footer links',
  health_icons: 'Health icons',
  about_timeline_items: 'Timeline',
  new_product_chips: 'Floating chips',
  brand_marketing_visuals: 'Brand marketing images',
  delivery_apps: 'Stores and apps',
  section_picks: 'Selected items',
}

/** Columns that mean the same in every table. */
const COMMON: Record<string, string> = {
  title: 'Title',
  name: 'Name',
  slug: 'Slug',
  description: 'Description',
  subtitle: 'Subtitle',
  content: 'Content',
  excerpt: 'Excerpt',
  image: 'Image',
  image_mobile: 'Mobile image',
  image_id: 'Image',
  mobile_image_id: 'Image (mobile)',
  preview_image: 'Preview image',
  icon_id: 'Icon',
  video: 'Video',
  video_id: 'Video',
  thumbnail_id: 'Thumbnail',
  gallery: 'Gallery',
  category: 'Category',
  author: 'Author',
  alt: 'Alt Text',
  caption: 'Caption',
  order: 'Order',
  sort_order: 'Sort Order',
  position: 'Order',
  label: 'Label',
  url: 'Link',
  link: 'Link',
  href: 'Link',
  email: 'Email',
  phone: 'Phone',
  address: 'Address',
  status: 'Status',
  published_at: 'Published At',
  is_published: 'Published',
  is_featured: 'Featured',
  is_new: 'New',
  meta_title: 'Meta Title',
  meta_description: 'Meta Description',
  meta_keywords: 'Meta Keywords',
  og_title: 'OG Title',
  og_description: 'OG Description',
  og_image_id: 'OG Image',
  brand_id: 'Brand',
  product_id: 'Product',
  language_code: 'Language',
  background_color: 'Background Color',
  logo_url: 'Logo',
  tags: 'Tags',
  key: 'Key',
  text: 'Text',
  type: 'Type',
  date: 'Date',
  platform: 'Platform',
  template: 'Site template',
}

const BY_TABLE: Record<string, Record<string, string>> = {
  footer_configs: {
    main_text: 'Main text',
    main_text2: 'Main text (highlighted part)',
    choose: '"Choose" title',
    follow_us: '"Follow us" title',
    contact_us: '"Contact us" title',
    contact_title: 'Phone numbers title',
    hours: 'Opening hours',
    newsletter: 'Newsletter title',
    newsletter_description: 'Newsletter description',
    email_placeholder: 'Email field placeholder',
    newsletter_button: 'Newsletter button text',
    home: '"Links" column title',
    help: '"Social networks" column title',
    copyright: 'Copyright',
    privacy_policy_text: 'Privacy policy link text',
    privacy_policy_url: 'Privacy policy link URL',
  },
  footer_links: { label: 'Text' },
  recipes: {
    people: 'People/Servings',
    preparation_time: 'Preparation Time (minutes)',
    image: 'Main Image',
    ingredients: 'Ingredients',
    instructions: 'Instructions',
    chef_tips: 'Chef tips',
    difficulty: 'Difficulty',
  },
  news: {
    image: 'Desktop image',
    gallery: 'Gallery desktop',
    gallery_mobile: 'Gallery mobile',
  },
  products: {
    image: 'Main Image',
    background_image: 'Background Image',
    available: 'Available Image',
    crunch_image: 'Crunch chip image',
    header_text_color: 'Header text color',
    color_button: 'Button color',
    text_color: 'Text color',
    name_description: 'Short description',
    second_color_button: 'Second button color',
    border_color: 'Border color',
    sizes: 'Sizes',
    weight: 'Weight',
    nutrition: 'Nutrition',
  },
  brands: { name: 'Brand Name', background: 'Background Color' },
  contact_configs: {
    subtitle_two: 'Second subtitle',
    form_title: 'Form Title',
    submit_label: 'Submit Button',
    offices_title: 'Offices Section Title',
    map_title: 'Map Title',
  },
  navigation_configs: { open_menu_label: 'Open Menu Label', close_menu_label: 'Close Menu Label' },
  menu_items: { parent_id: 'Parent (submenu of)', action: 'When clicked', is_external: 'External link' },
  health_configs: {
    videos_section_title: 'Videos section title',
    videos_section_description: 'Videos section description',
  },
  health_icons: { image_id: 'Icon', link_url: 'Link' },
  modals: {
    trigger_label: 'Trigger Label',
    close_label: 'Close Label',
    image_alt: 'Image Alt Text',
    paragraphs: 'Paragraphs',
  },
  home_videos: { image_id: 'Cover image' },
  delivery_apps: { icon_id: 'Logo' },
  about_timeline_items: { year: 'Year', image_id: 'Image (desktop)' },
  brand_marketing_visuals: {
    brand_slug: 'Brand',
    image_id: 'Hero image (desktop)',
    mobile_image_id: 'Hero image (mobile)',
    image_chip1_id: 'Chip 1',
    image_chip2_id: 'Chip 2',
    image_chip3_id: 'Chip 3',
    image_chip4_id: 'Chip 4',
    image_product_preview_id: 'Product preview fallback',
  },
  section_picks: { item_id: 'Item', collection: 'Collection' },
  sites: {
    domain: 'Production domain',
    default_language_code: 'Default Language Code',
    default_meta_title: 'Default Meta Title',
    default_meta_description: 'Default Meta Description',
    robots_txt: 'Robots.txt',
    favicon_url: 'Favicon',
    google_analytics_id: 'Google Analytics ID',
    google_tag_manager_id: 'Google Tag Manager ID',
    facebook_pixel_id: 'Facebook Pixel ID',
    enabled_modules: 'Modules',
    home_sections: 'Home sections',
    sitemap_enabled: 'Sitemap',
  },
  pages: { featured_image_id: 'Featured image', parent_id: 'Parent page', author_id: 'Author' },
  page_banners: {
    banner_type: 'Type',
    desktop_media_id: 'Desktop image',
    mobile_media_id: 'Mobile image',
  },
  top_messages: { title: 'Text' },
  site_texts: { value: 'Text' },
}

const ACRONYMS = new Set(['seo', 'og', 'cta', 'url', 'html', 'css', 'js', 'id', 'ab'])

/** "hero_title_line1" → "Hero title line 1". */
function humanize(column: string): string {
  const words = column
    .replace(/_id$/, '')
    .replace(/([a-z])(\d)/g, '$1_$2')
    .split('_')
    .filter(Boolean)
    .map((word) => (ACRONYMS.has(word) ? word.toUpperCase() : word))
  const text = words.join(' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const tableLabel = (t: TFunction, table: string) => t(TABLES[table] ?? humanize(table))

export const fieldLabel = (t: TFunction, table: string, column: string) =>
  t(BY_TABLE[table]?.[column] ?? COMMON[column] ?? humanize(column))

/** Label of an entry of a version's "changes": a column of the item, or one of its tables. */
export function changeLabel(t: TFunction, type: string, name: string): string {
  const table = TYPE_TABLE[type] ?? type
  return name in TABLES ? tableLabel(t, name) : fieldLabel(t, table, name)
}

export const mainTable = (type: string) => TYPE_TABLE[type] ?? type
