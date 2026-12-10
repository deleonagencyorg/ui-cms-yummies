import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'
import type { Pagination } from './departments'

export interface PromotionMeta {
  title: string
  description: string
}

export interface PromotionSections {
  activeTitle: string
  endedTitle: string
}

export interface PromotionLabels {
  activeBadge: string
  endedBadge: string
  validity: string
  viewPromo: string
}

export interface PromotionEmptyState {
  title: string
  description: string
}

export interface PromotionCta {
  title: string
  description: string
  buttonText: string
  buttonUrl: string
  image: string
}

export interface PromotionPageUI {
  sections: PromotionSections
  labels: PromotionLabels
  emptyState: PromotionEmptyState
  cta: PromotionCta
}

export interface PromotionPageConfig {
  id: string
  siteId: string
  languageCode: string
  meta: PromotionMeta
  ui: PromotionPageUI
  createdAt: string
  updatedAt: string
}

export interface UpsertPromotionPageConfigRequest {
  siteId: string
  languageCode: string
  meta: PromotionMeta
  ui: PromotionPageUI
}

export interface PromotionPageFiltersRequest {
  siteId: string
  languageCode: string
}

export interface PromotionDetailHero {
  title: string
  subtitle: string
  description: string
  buttonText: string
  buttonUrl: string
  backgroundImage: string
  backgroundImageMobile: string
  image: string
  imageMobile: string
}

export interface PromotionDetailAbout {
  title: string
  content: string[]
}

export interface PromotionDetailStepItem {
  title: string
  description: string
}

export interface PromotionDetailSteps {
  title: string
  items: PromotionDetailStepItem[]
}

export interface PromotionDetailPrizeItem {
  title: string
}

export interface PromotionDetailPrizes {
  title: string
  items: PromotionDetailPrizeItem[]
  buttonText: string
  buttonUrl: string
}

export interface PromotionDetailTerms {
  title: string
  description: string
  buttonText: string
  url: string
}

export interface PromotionDetailFaqItem {
  q?: string
  a?: string
  title?: string
}

export interface PromotionDetailFaqs {
  title: string
  items: PromotionDetailFaqItem[]
}

export interface PromotionDetail {
  hero: PromotionDetailHero
  about: PromotionDetailAbout
  steps: PromotionDetailSteps
  prizes: PromotionDetailPrizes
  terms: PromotionDetailTerms
  faqs: PromotionDetailFaqs
}

export interface PromotionResponse {
  id: string
  siteId: string
  languageCode: string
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
  createdAt: string
  updatedAt: string
}

export interface PromotionListResponse {
  data: PromotionResponse[]
  pagination: Pagination
}

export interface CreatePromotionRequest {
  siteId: string
  languageCode: string
  slug: string
  image?: string
  description?: string
  urls?: string[]
  termsUrl?: string
  startDate?: string
  endDate?: string
  sortOrder?: number
  isPublished?: boolean
  detail?: PromotionDetail
}

export interface UpdatePromotionRequest {
  siteId?: string
  languageCode?: string
  slug?: string
  image?: string
  description?: string
  urls?: string[]
  termsUrl?: string
  startDate?: string
  endDate?: string
  sortOrder?: number
  isPublished?: boolean
  detail?: PromotionDetail
}

export interface PromotionFiltersRequest {
  siteId?: string
  languageCode?: string
  page?: number
  pageSize?: number
}

export const emptyPromotionDetail = (): PromotionDetail => ({
  hero: {
    title: '',
    subtitle: '',
    description: '',
    buttonText: '',
    buttonUrl: '',
    backgroundImage: '',
    backgroundImageMobile: '',
    image: '',
    imageMobile: '',
  },
  about: { title: '', content: [] },
  steps: { title: '', items: [] },
  prizes: { title: '', items: [], buttonText: '', buttonUrl: '' },
  terms: { title: '', description: '', buttonText: '', url: '' },
  faqs: { title: '', items: [] },
})

export const emptyPromotionPageUI = (): PromotionPageUI => ({
  sections: { activeTitle: '', endedTitle: '' },
  labels: { activeBadge: '', endedBadge: '', validity: '', viewPromo: '' },
  emptyState: { title: '', description: '' },
  cta: { title: '', description: '', buttonText: '', buttonUrl: '', image: '' },
})

export const promotionActions = {
  getPage: async (filters: PromotionPageFiltersRequest) => {
    const response = await axiosInstance.get<{ data: PromotionPageConfig | null }>(
      API_ENDPOINTS.PROMOTIONS.PAGE,
      { params: filters }
    )
    return response.data.data
  },

  upsertPage: async (data: UpsertPromotionPageConfigRequest) => {
    const response = await axiosInstance.put<PromotionPageConfig>(
      API_ENDPOINTS.PROMOTIONS.PAGE,
      data
    )
    return response.data
  },

  getAll: async (filters?: PromotionFiltersRequest) => {
    const response = await axiosInstance.get<PromotionListResponse>(
      API_ENDPOINTS.PROMOTIONS.BASE,
      { params: filters }
    )
    return response.data
  },

  getById: async (id: string) => {
    const response = await axiosInstance.get<PromotionResponse>(
      API_ENDPOINTS.PROMOTIONS.BY_ID(id)
    )
    return response.data
  },

  create: async (data: CreatePromotionRequest) => {
    const response = await axiosInstance.post<PromotionResponse>(
      API_ENDPOINTS.PROMOTIONS.BASE,
      data
    )
    return response.data
  },

  update: async (id: string, data: UpdatePromotionRequest) => {
    const response = await axiosInstance.put<PromotionResponse>(
      API_ENDPOINTS.PROMOTIONS.BY_ID(id),
      data
    )
    return response.data
  },

  delete: async (id: string) => {
    await axiosInstance.delete(API_ENDPOINTS.PROMOTIONS.BY_ID(id))
  },
}
