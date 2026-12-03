import type { AdminPermissions, PermissionKey, UserRole } from './permissions.constants';

export function hasPermission(
  role: UserRole,
  permissions: AdminPermissions | undefined,
  permissionKey: PermissionKey
): boolean {
  if (role === 'SUPERADMIN') return true;
  if (role === 'ADMIN') {
    return permissions ? Boolean(permissions[permissionKey]) : false;
  }
  return false;
}
