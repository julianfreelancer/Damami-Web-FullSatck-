'use client';

import React from 'react';
import { Navigate } from '@/lib/router';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../permissions/permissions.constants';

interface RoleProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({ allowedRoles, children }) => {
  const { role } = useAuth();

  if (!allowedRoles.includes(role)) {
    if (role === 'SUPERADMIN') return <Navigate to="/superadmin/dashboard" replace />;
    if (role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/user/dashboard" replace />;
  }

  return <>{children}</>;
};
