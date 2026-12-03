'use client';

import { AdminPaymentsPage } from '../../../modules/admin/pages/AdminPaymentsPage';
import { PermissionProtectedRoute } from '../../../routes/PermissionProtectedRoute';

export default function Page() {
  return (
    <PermissionProtectedRoute permissionKey="payments">
      <AdminPaymentsPage />
    </PermissionProtectedRoute>
  );
}
