'use client';

import React from 'react';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleProtectedRoute } from './RoleProtectedRoute';

/** Guards + layout for every /admin/* page (was nested <Route>s in App.tsx). */
export const AdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ProtectedRoute>
    <RoleProtectedRoute allowedRoles={['ADMIN']}>
      <AdminLayout>{children}</AdminLayout>
    </RoleProtectedRoute>
  </ProtectedRoute>
);
