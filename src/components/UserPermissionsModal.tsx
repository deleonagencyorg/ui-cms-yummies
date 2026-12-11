import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { PERMISSIONS } from '@/constants/permissions'
import { useManageUserPermissions } from '@/mutations/permissions'
import { isPermission, usePermissions, useUserPermissions } from '@/queries/permissions'
import { Button } from '@/shared/components/atoms/button'
import { Checkbox } from '@/shared/components/atoms/checkbox'
import { Spinner } from '@/shared/components/atoms/spinner'
import { Modal } from '@/shared/components/organisms/modal'

interface UserPermissionsModalProps {
  user: { id: number; name: string }
  onClose: () => void
}

/** What a user may do beyond the rest of the CMS. For root users. */
export default function UserPermissionsModal({ user, onClose }: UserPermissionsModalProps) {
  const { t } = useTranslation()
  const permissions = usePermissions()
  const granted = useUserPermissions(user.id)
  const manage = useManageUserPermissions({ onSuccess: onClose })
  /** Only what was changed here, by permission ID. */
  const [changes, setChanges] = useState<Record<number, boolean>>({})

  const isGranted = (id: number) => !!granted.data?.some((item) => item.permissionId === id)
  // Only those the API checks: granting any other would do nothing.
  const rows = [
    {
      key: PERMISSIONS.MANAGE_BRANDING,
      label: t('Change the CMS name and logo'),
      description: t('They are shown to everyone, also on the login page.'),
    },
  ].flatMap(({ key, ...texts }) => {
    const permission = permissions.data?.find((item) => isPermission(item, key))
    return permission ? [{ id: permission.id, ...texts }] : []
  })
  const changed = rows.filter(({ id }) => id in changes && changes[id] !== isGranted(id))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    manage.mutate({
      userId: user.id,
      addPermissionIds: changed.filter(({ id }) => changes[id]).map(({ id }) => id),
      removePermissionIds: changed.filter(({ id }) => !changes[id]).map(({ id }) => id),
    })
  }

  const loading = permissions.isLoading || granted.isLoading
  const failed = !loading && (permissions.isError || granted.isError || rows.length === 0)

  return (
    <Modal
      title={t('Permissions')}
      description={user.name}
      size="sm"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" disabled={changed.length === 0} loading={manage.isPending}>{t('Save')}</Button>
        </>
      }
    >
      {loading && <Spinner />}
      {failed && <p role="alert">{t('The permissions could not be loaded. Check that the API is up to date.')}</p>}
      {!loading &&
        !failed &&
        rows.map(({ id, label, description }) => (
          <Checkbox
            key={id}
            label={label}
            description={description}
            checked={changes[id] ?? isGranted(id)}
            onChange={(e) => setChanges({ ...changes, [id]: e.target.checked })}
          />
        ))}
    </Modal>
  )
}
