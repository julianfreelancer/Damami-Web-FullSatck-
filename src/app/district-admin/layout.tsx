'use client';

import type { ReactNode } from 'react';
import { DistrictAdminShell } from '../../routes/DistrictAdminShell';

export default function DistrictAdminRootLayout({ children }: { children: ReactNode }) {
  return <DistrictAdminShell>{children}</DistrictAdminShell>;
}
