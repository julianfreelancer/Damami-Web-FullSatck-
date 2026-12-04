import { isSubAdminRole, type AdminPermissions, type PermissionKey, type UserRole } from './permissions.constants';

export function hasPermission(
  role: UserRole,
  permissions: AdminPermissions | undefined,
  permissionKey: PermissionKey
): boolean {
  if (role === 'SUPERADMIN') return true;
  if (isSubAdminRole(role)) {
    return permissions ? Boolean(permissions[permissionKey]) : false;
  }
  return false;
}
