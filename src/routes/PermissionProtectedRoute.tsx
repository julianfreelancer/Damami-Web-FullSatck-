'use client';

import React from 'react';
import { Navigate } from '@/lib/router';
import { useAuth } from '../contexts/AuthContext';
import type { PermissionKey } from '../permissions/permissions.constants';
import { hasPermission } from '../permissions/permission.utils';

interface PermissionProtectedRouteProps {
  permissionKey: PermissionKey;
  children: React.ReactNode;
}

export const PermissionProtectedRoute: React.FC<PermissionProtectedRouteProps> = ({
  permissionKey,
  children,
}) => {
  const { role, permissions, isAuthReady } = useAuth();

  if (!isAuthReady) {
    return null;
  }

  const allowed = hasPermission(role, permissions, permissionKey);

  if (!allowed) {
    const deniedPath =
      role === 'TEHSIL_ADMIN'
        ? '/tehsil-admin/access-denied'
        : role === 'DISTRICT_ADMIN'
          ? '/district-admin/access-denied'
          : '/admin/access-denied';
    return <Navigate to={deniedPath} replace />;
  }

  return <>{children}</>;
};
