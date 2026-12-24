'use client';

import { Suspense, useEffect, type ReactNode } from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { LanguageProvider } from '../contexts/LanguageContext';

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Purge legacy mock data cache to ensure 100% real database data operations
    localStorage.removeItem('app_users_mock');
    localStorage.removeItem('app_admins_mock');
    localStorage.removeItem('admin_permissions_session');
  }, []);

  return (
    <LanguageProvider>
      <AuthProvider>
        <Suspense fallback={null}>{children}</Suspense>
      </AuthProvider>
    </LanguageProvider>
  );
}
