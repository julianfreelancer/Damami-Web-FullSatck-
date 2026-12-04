'use client';

import React from 'react';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleProtectedRoute } from './RoleProtectedRoute';

/** Guards + layout for every /tehsil-admin/* page. */
export const TehsilAdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute>
    <RoleProtectedRoute allowedRoles={['TEHSIL_ADMIN']}>
      <AdminLayout>{children}</AdminLayout>
    </RoleProtectedRoute>
  </ProtectedRoute>
);
