import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'
import type { MultimediaResponse } from './multimedia'

export type SectionListEndpoint =
  (typeof API_ENDPOINTS.SECTION_LISTS)[keyof typeof API_ENDPOINTS.SECTION_LISTS]

/** Content type of each list in the versions API. */
export const SECTION_LIST_TYPES: Record<SectionListEndpoint, string> = {
  [API_ENDPOINTS.SECTION_LISTS.FOOTER_LINKS]: 'footer_links',
  [API_ENDPOINTS.SECTION_LISTS.DELIVERY_APPS]: 'delivery_apps',
  [API_ENDPOINTS.SECTION_LISTS.HEALTH_ICONS]: 'health_icons',
  [API_ENDPOINTS.SECTION_LISTS.HOME_VIDEOS]: 'home_videos',
  [API_ENDPOINTS.SECTION_LISTS.ABOUT_TIMELINE]: 'about_timeline',
  [API_ENDPOINTS.SECTION_LISTS.NEW_PRODUCT_CHIPS]: 'new_product_chips',
  [API_ENDPOINTS.SECTION_LISTS.BRAND_MARKETING_VISUALS]: 'brand_marketing',
}

export interface HealthIcon {
  id?: string
  title: string
  description: string
  imageId: string | null
  imageUrl?: string
  image?: MultimediaResponse
  linkUrl: string
}

export interface HomeVideo {
  id?: string
  title: string
  description: string
  videoId: string | null
  video?: MultimediaResponse
  imageId: string | null
  imageUrl?: string
  image?: MultimediaResponse
}

export interface AboutTimelineItem {
  id?: string
  year: string
  text: string
  imageId: string | null
  imageUrl?: string
  image?: MultimediaResponse
  mobileImageId: string | null
  mobileImageUrl?: string
  mobileImage?: MultimediaResponse
}

export interface SectionListResponse<T> {
  data: T[]
}

export const sectionListActions = {
  getAll: async <T>(endpoint: SectionListEndpoint, siteId: string, languageCode: string, section?: string) => {
    const response = await axiosInstance.get<SectionListResponse<T>>(endpoint, {
      params: { siteId, languageCode, section: section || undefined },
    })
    return response.data
  },

  replace: async <T>(endpoint: SectionListEndpoint, siteId: string, languageCode: string, items: T[], section?: string) => {
    const response = await axiosInstance.put<SectionListResponse<T>>(endpoint, {
      siteId,
      languageCode,
      section: section || undefined,
      items,
    })
    return response.data
  },
}
