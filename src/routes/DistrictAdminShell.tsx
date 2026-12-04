'use client';

import React from 'react';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleProtectedRoute } from './RoleProtectedRoute';

/** Guards + layout for every /district-admin/* page. */
export const DistrictAdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute>
    <RoleProtectedRoute allowedRoles={['DISTRICT_ADMIN']}>
      <AdminLayout>{children}</AdminLayout>
    </RoleProtectedRoute>
  </ProtectedRoute>
);
