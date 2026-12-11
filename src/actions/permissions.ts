import axiosInstance from '@/lib/axios'
import { API_ENDPOINTS } from '@/constants/api'

export interface PermissionResponse {
  id: number
  application?: { id: number; name: string }
  action?: { id: number; name: string; key: string }
}

export interface UserPermissionResponse {
  id: number
  userId: number
  permissionId: number
  permission?: PermissionResponse
}

export interface ManageUserPermissionsRequest {
  userId: number
  addPermissionIds: number[]
  removePermissionIds: number[]
}

/** The most the API returns at once. */
const ALL = { page: 1, pageSize: 100 }

export const permissionsActions = {
  getAll: async () => {
    const response = await axiosInstance.get<{ data: PermissionResponse[] }>(API_ENDPOINTS.PERMISSIONS.BASE, { params: ALL })
    return response.data.data
  },
  getMine: async () => {
    const response = await axiosInstance.get<{ data: UserPermissionResponse[] }>(API_ENDPOINTS.USER_PERMISSIONS.MY_PERMISSIONS)
    return response.data.data
  },
  /** Root users only. */
  getByUser: async (userId: number) => {
    const response = await axiosInstance.get<{ data: UserPermissionResponse[] }>(API_ENDPOINTS.USER_PERMISSIONS.BASE, {
      params: { ...ALL, userId },
    })
    return response.data.data
  },
  /** Root users only. */
  manage: async (data: ManageUserPermissionsRequest) => {
    await axiosInstance.post(API_ENDPOINTS.USER_PERMISSIONS.MANAGE, data)
  },
}
