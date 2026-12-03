import React from 'react';
import { DashboardLayout } from './DashboardLayout';

export const SuperAdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <DashboardLayout>{children}</DashboardLayout>;
};
