'use client';

import { UserDetailsPage } from '../../../../modules/admin/pages/UserDetailsPage';
import { PermissionProtectedRoute } from '../../../../routes/PermissionProtectedRoute';

export default function Page() {
  return (
    <PermissionProtectedRoute permissionKey="users">
      <UserDetailsPage />
    </PermissionProtectedRoute>
  );
}
