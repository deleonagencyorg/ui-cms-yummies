import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'

/** The token itself is never returned by the API. */
export interface VercelSettingsResponse {
  connected: boolean
  source: 'cms' | 'server' | 'none'
  tokenHint?: string
  tokenUnreadable: boolean
  teamId: string
  canStoreSecrets: boolean
  updatedAt?: string
}

export interface UpdateVercelSettingsRequest {
  /** Omit to keep the stored token. */
  token?: string
  teamId: string
}

export const vercelSettingsActions = {
  get: async () => {
    const response = await axiosInstance.get<VercelSettingsResponse>(API_ENDPOINTS.VERCEL_SETTINGS)
    return response.data
  },
  update: async (data: UpdateVercelSettingsRequest) => {
    const response = await axiosInstance.put<VercelSettingsResponse>(API_ENDPOINTS.VERCEL_SETTINGS, data)
    return response.data
  },
  disconnect: async () => {
    const response = await axiosInstance.delete<VercelSettingsResponse>(API_ENDPOINTS.VERCEL_SETTINGS)
    return response.data
  },
}
