'use client';

import type { ReactNode } from 'react';
import { TehsilAdminShell } from '../../routes/TehsilAdminShell';

export default function TehsilAdminRootLayout({ children }: { children: ReactNode }) {
  return <TehsilAdminShell>{children}</TehsilAdminShell>;
}
