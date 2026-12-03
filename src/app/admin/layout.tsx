'use client';

import type { ReactNode } from 'react';
import { AdminShell } from '../../routes/AdminShell';

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
