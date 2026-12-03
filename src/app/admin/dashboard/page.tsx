'use client';

import { AdminDashboardPage } from '../../../modules/admin/pages/AdminDashboardPage';
import { PermissionProtectedRoute } from '../../../routes/PermissionProtectedRoute';

export default function Page() {
  return (
    <PermissionProtectedRoute permissionKey="dashboard">
      <AdminDashboardPage />
    </PermissionProtectedRoute>
  );
}
