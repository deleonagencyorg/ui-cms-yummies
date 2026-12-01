import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'
import type { Pagination } from './departments'

export interface FranchiseCta {
  text: string
  href: string
}

export interface FranchiseHeroTitle {
  line1: string
  line2: string
  line3: string
  line4: string
}

export interface FranchiseHero {
  title: FranchiseHeroTitle
  description: string
  subtextBefore: string
  subtextHighlight: string
  subtextAfter: string
  cta: FranchiseCta
  logo: string
  image: string
  palmLeft: string
  palmRight: string
}

export interface FranchiseWhyInvestSlide {
  image: string
  alt: string
  order: number
}

export interface FranchiseWhyInvest {
  title: string
  cta: FranchiseCta
  slides: FranchiseWhyInvestSlide[]
}

export interface FranchiseCtaDownload {
  title: string
  text: string
  button: FranchiseCta
}

export interface FranchiseGalleryImage {
  src: string
  alt: string
  order: number
}

export interface FranchiseGallery {
  title: string
  centerIcon: string
  images: FranchiseGalleryImage[]
  cta: FranchiseCta
}

export interface FranchiseStep {
  icon: string
  title: string
  description: string
  order: number
}

export interface FranchiseSteps {
  items: FranchiseStep[]
}

export interface FranchiseWhatsapp {
  phone: string
  message: string
  label: string
}

export interface FranchiseSuccessModal {
  badge: string
  title: string
  message: string
  buttonText: string
}

export interface FranchiseContact {
  title: string
  subtitle: string
  buttonText: string
  disclaimer: string
  successModal: FranchiseSuccessModal
}

export interface FranchiseSeo {
  siteName: string
  title: string
  description: string
  keywords: string
  ogImage: string
  ogImageAlt: string
  locale: string
  themeColor: string
  favicon: string
  organizationName: string
  organizationUrl: string
  author: string
}

export interface FranchiseNavItem {
  label: string
  href: string
  order: number
}

export interface FranchiseConfig {
  id: string
  siteId: string
  languageCode: string
  navigation: FranchiseNavItem[]
  hero: FranchiseHero
  whyInvest: FranchiseWhyInvest
  ctaDownload: FranchiseCtaDownload
  gallery: FranchiseGallery
  steps: FranchiseSteps
  whatsapp: FranchiseWhatsapp
  contact: FranchiseContact
  seo: FranchiseSeo
  createdAt: string
  updatedAt: string
}

export interface FranchiseListResponse {
  data: FranchiseConfig[]
  pagination: Pagination
}

export interface CreateFranchiseConfigRequest {
  siteId: string
  languageCode: string
  navigation: FranchiseNavItem[]
  hero: FranchiseHero
  whyInvest: FranchiseWhyInvest
  ctaDownload: FranchiseCtaDownload
  gallery: FranchiseGallery
  steps: FranchiseSteps
  whatsapp: FranchiseWhatsapp
  contact: FranchiseContact
  seo: FranchiseSeo
}

export type UpdateFranchiseConfigRequest = CreateFranchiseConfigRequest

export interface FranchiseFiltersRequest {
  languageCode?: string
  siteId?: string
  page?: number
  pageSize?: number
}

export const franchiseActions = {
  getAll: async (filters?: FranchiseFiltersRequest) => {
    const response = await axiosInstance.get<FranchiseListResponse>(
      API_ENDPOINTS.FRANCHISES.BASE,
      { params: filters }
    )
    return response.data
  },

  getById: async (id: string) => {
    const response = await axiosInstance.get<FranchiseConfig>(
      API_ENDPOINTS.FRANCHISES.BY_ID(id)
    )
    return response.data
  },

  create: async (data: CreateFranchiseConfigRequest) => {
    const response = await axiosInstance.post<FranchiseConfig>(
      API_ENDPOINTS.FRANCHISES.BASE,
      data
    )
    return response.data
  },

  update: async (id: string, data: UpdateFranchiseConfigRequest) => {
    const response = await axiosInstance.put<FranchiseConfig>(
      API_ENDPOINTS.FRANCHISES.BY_ID(id),
      data
    )
    return response.data
  },

  delete: async (id: string) => {
    await axiosInstance.delete(API_ENDPOINTS.FRANCHISES.BY_ID(id))
  },
}
