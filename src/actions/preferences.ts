import { isAxiosError } from 'axios'
import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS, TOKEN_STORAGE_KEY } from '@/constants/api'
import type { Preferences, PreferencesRemote } from '@/shared/lib/preferences_store'

function tokenUserId(): string | null {
  try {
    const payload = localStorage.getItem(TOKEN_STORAGE_KEY)!.split('.')[1]
    return String(JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).userId)
  } catch {
    return null
  }
}

/** The signed-in user's UI settings. The API takes the user from the token. */
export const preferencesActions: PreferencesRemote = {
  getAll: async () => {
    // Short, because the first visit on a device waits for it.
    const response = await axiosInstance.get<Preferences>(API_ENDPOINTS.PREFERENCES.BASE, { timeout: 5000 })
    return response.data
  },
  set: async (key, value) => {
    await axiosInstance.put(API_ENDPOINTS.PREFERENCES.BY_KEY(key), { value })
  },
  remove: async (key) => {
    await axiosInstance.delete(API_ENDPOINTS.PREFERENCES.BY_KEY(key))
  },
  isSignedInAs: (userId) => tokenUserId() === userId,
  isRefused: (error) => isAxiosError(error) && [400, 413, 422].includes(error.response?.status ?? 0),
}
