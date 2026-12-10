import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'

export interface SectionPick {
  id: string
  section: string
  collection: string
  itemId: string
  order: number
}

export const sectionPickActions = {
  getAll: async (siteId: string, languageCode: string, section?: string) => {
    const response = await axiosInstance.get<{ data: SectionPick[] }>(API_ENDPOINTS.SECTION_PICKS, {
      params: { siteId, languageCode, section: section || undefined },
    })
    return response.data
  },

  replace: async (
    siteId: string,
    languageCode: string,
    section: string,
    collection: string,
    itemIds: string[],
  ) => {
    const response = await axiosInstance.put<{ data: SectionPick[] }>(API_ENDPOINTS.SECTION_PICKS, {
      siteId,
      languageCode,
      section,
      collection,
      items: itemIds.map((itemId) => ({ itemId })),
    })
    return response.data
  },
}
