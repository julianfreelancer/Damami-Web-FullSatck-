'use client';

import { AdminCertificatesPage } from '../../../modules/admin/pages/AdminCertificatesPage';
import { PermissionProtectedRoute } from '../../../routes/PermissionProtectedRoute';

export default function Page() {
  return (
    <PermissionProtectedRoute permissionKey="certificates">
      <AdminCertificatesPage />
    </PermissionProtectedRoute>
  );
}
