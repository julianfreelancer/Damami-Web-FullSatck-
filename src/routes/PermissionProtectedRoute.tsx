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
  const { role, permissions } = useAuth();

  const allowed = hasPermission(role, permissions, permissionKey);

  if (!allowed) {
    return <Navigate to="/admin/access-denied" replace />;
  }

  return <>{children}</>;
};
