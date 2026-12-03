'use client';

import { AdminUsersPage } from '../../../modules/admin/pages/AdminUsersPage';
import { PermissionProtectedRoute } from '../../../routes/PermissionProtectedRoute';

export default function Page() {
  return (
    <PermissionProtectedRoute permissionKey="paidUsers">
      <AdminUsersPage />
    </PermissionProtectedRoute>
  );
}
