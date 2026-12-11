import { useQuery } from '@tanstack/react-query'
import { permissionsActions, type PermissionResponse } from '@/actions/permissions'
import type { PermissionKey } from '@/constants/permissions'
import { useAuth } from '@/contexts/AuthContext'

export const USER_PERMISSIONS_KEY = ['user-permissions'] as const

export const isPermission = (permission: PermissionResponse | undefined, { application, action }: PermissionKey) =>
  permission?.application?.name === application && permission.action?.key === action

/** Whether the signed-in user can do something. Root users can do everything. */
export function usePermission(key: PermissionKey) {
  const { user } = useAuth()
  const isRoot = !!user?.isRoot
  const { data, isLoading } = useQuery({
    // By user: the cache outlives signing out and in as someone else.
    queryKey: [...USER_PERMISSIONS_KEY, 'me', user?.id],
    queryFn: permissionsActions.getMine,
    enabled: !!user && !isRoot,
    retry: false,
  })
  return { allowed: isRoot || !!data?.some((granted) => isPermission(granted.permission, key)), isLoading }
}

export const usePermissions = () =>
  useQuery({ queryKey: ['permissions'], queryFn: permissionsActions.getAll })

/** Root users only: the API answers 403 to everyone else. */
export const useUserPermissions = (userId: number) =>
  useQuery({
    queryKey: [...USER_PERMISSIONS_KEY, userId],
    queryFn: () => permissionsActions.getByUser(userId),
    // The dialog fills its checkboxes from this, so never from an old copy.
    gcTime: 0,
  })
