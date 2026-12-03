'use client';

import React from 'react';
import { SuperAdminLayout } from '../layouts/SuperAdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleProtectedRoute } from './RoleProtectedRoute';

/** Guards + layout for every /superadmin/* page (and the legacy /users/:userId URL). */
export const SuperAdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute>
    <RoleProtectedRoute allowedRoles={['SUPERADMIN']}>
      <SuperAdminLayout>{children}</SuperAdminLayout>
    </RoleProtectedRoute>
  </ProtectedRoute>
);
