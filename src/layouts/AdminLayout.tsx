import React from 'react';
import { DashboardLayout } from './DashboardLayout';

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <DashboardLayout>{children}</DashboardLayout>;
};
