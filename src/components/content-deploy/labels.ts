import type { TFunction } from 'i18next'
import type { ReviewReason } from '@/actions/content'

const TYPE_LABELS: Record<string, string> = {
  page: 'Page',
  product: 'Product',
  recipe: 'Recipe',
  news: 'News article',
  brand: 'Brand',
  promotion: 'Promotion',
  promotion_page: 'Promotions page',
  navigation: 'Menu',
  footer: 'Footer',
  contact: 'Contact page',
  health: 'Health page',
  descubrenos: 'Discover us',
  franchise: 'Franchises page',
  gallery_image: 'Gallery image',
  modal: 'Pop-up',
  social_media: 'Social network',
  top_message: 'Top message',
  product_category: 'Product category',
  site_text: 'Site text',
  site_settings: 'Site settings',
  home_videos: 'List of videos',
  footer_links: 'Footer links',
  health_icons: 'Health icons',
  about_timeline: 'Timeline',
  new_product_chips: 'Floating chips',
  brand_marketing: 'Brand marketing images',
  delivery_apps: 'Stores and apps',
  section_picks: 'Selected items',
}

export const contentTypeLabel = (t: TFunction, type: string) => t(TYPE_LABELS[type] ?? type)

export function reviewReasonLabel(t: TFunction, reason: ReviewReason | undefined): string {
  switch (reason) {
    case 'no_preview_environment':
      return t('The site has no preview environment to review it on.')
    case 'not_on_preview':
      return t('Send it to a preview environment first.')
    case 'preview_not_built':
      return t('Wait until the preview finishes building with this version.')
    default:
      return ''
  }
}

export function apiError(error: unknown) {
  return (error as { response?: { data?: { error?: string; code?: string; details?: unknown } } }).response?.data
}
