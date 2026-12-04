'use client';

import { AreaAdminDashboardPage } from '../../../modules/admin/pages/AreaAdminDashboardPage';
import { PermissionProtectedRoute } from '../../../routes/PermissionProtectedRoute';

export default function Page() {
  return (
    <PermissionProtectedRoute permissionKey="dashboard">
      <AreaAdminDashboardPage />
    </PermissionProtectedRoute>
  );
}
