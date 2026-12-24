'use client';

import React from 'react';
import { Navigate } from '@/lib/router';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../permissions/permissions.constants';

interface RoleProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const getDashboardPathForRole = (role: UserRole): string => {
  if (role === 'SUPERADMIN') return '/superadmin/dashboard';
  if (role === 'TEHSIL_ADMIN') return '/tehsil-admin/dashboard';
  if (role === 'DISTRICT_ADMIN') return '/district-admin/dashboard';
  if (role === 'ADMIN') return '/admin/dashboard';
  return '/user/dashboard';
};

export const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({ allowedRoles, children }) => {
  const { role, isAuthReady } = useAuth();

  if (!isAuthReady) {
    return null;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={getDashboardPathForRole(role)} replace />;
  }

  return <>{children}</>;
};
