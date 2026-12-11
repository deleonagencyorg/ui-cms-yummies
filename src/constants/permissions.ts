/** Permissions the API checks. Keep in step with its models/permission.model.go. */
export const PERMISSIONS = {
  MANAGE_BRANDING: { application: 'branding', action: 'manage' },
} as const

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
