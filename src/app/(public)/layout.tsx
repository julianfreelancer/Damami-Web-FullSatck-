'use client';

import type { ReactNode } from 'react';
import { UserLayout } from '../../layouts/UserLayout';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <UserLayout>{children}</UserLayout>;
}
