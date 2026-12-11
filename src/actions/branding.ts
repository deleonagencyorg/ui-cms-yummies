import axios from 'axios'
import axiosInstance from '@/lib/axios'
import { API_BASE_URL, API_ENDPOINTS } from '@/constants/api'

/** Null means the default. */
export interface BrandingResponse {
  name: string | null
  logo: string | null
  favicon: string | null
}

/** Only what is set changes. */
export interface UpdateBrandingRequest {
  /** Empty goes back to the default. */
  name?: string
  /** Null goes back to the default. */
  logo?: File | null
  favicon?: File | null
}

export const brandingActions = {
  /**
   * Public, and asked for on the login page. Not through axiosInstance: an API
   * without this route answers 401, which there means "go to /login", forever.
   */
  get: async () => {
    const response = await axios.get<BrandingResponse>(`${API_BASE_URL}${API_ENDPOINTS.BRANDING}`, { timeout: 10000 })
    return response.data
  },

  update: async (data: UpdateBrandingRequest) => {
    const form = new FormData()
    if (data.name !== undefined) form.append('name', data.name)
    if (data.logo) form.append('logo', data.logo)
    if (data.logo === null) form.append('removeLogo', 'true')
    if (data.favicon) form.append('favicon', data.favicon)
    if (data.favicon === null) form.append('removeFavicon', 'true')

    const response = await axiosInstance.put<BrandingResponse>(API_ENDPOINTS.BRANDING, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },
}
