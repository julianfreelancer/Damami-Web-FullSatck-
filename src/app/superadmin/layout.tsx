'use client';

import type { ReactNode } from 'react';
import { SuperAdminShell } from '../../routes/SuperAdminShell';

export default function SuperAdminRootLayout({ children }: { children: ReactNode }) {
  return <SuperAdminShell>{children}</SuperAdminShell>;
}
