'use client';

import { AdminAnalyticsPage } from '../../../modules/admin/pages/AdminAnalyticsPage';
import { PermissionProtectedRoute } from '../../../routes/PermissionProtectedRoute';

export default function Page() {
  return (
    <PermissionProtectedRoute permissionKey="analytics">
      <AdminAnalyticsPage />
    </PermissionProtectedRoute>
  );
}
