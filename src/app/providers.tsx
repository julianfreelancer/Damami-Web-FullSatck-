'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { AuthProvider } from '../contexts/AuthContext';
import { LanguageProvider } from '../contexts/LanguageContext';

/**
 * The original app was a pure client-side SPA: auth role, permissions and language are
 * read from localStorage when the providers initialise. To keep that behaviour exactly
 * (and avoid server/client hydration mismatches or a wrong redirect to /login on refresh)
 * the tree is rendered only after the component has mounted in the browser.
 */
export function Providers({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Purge legacy mock data cache to ensure 100% real database data operations
    localStorage.removeItem('app_users_mock');
    localStorage.removeItem('app_admins_mock');
    localStorage.removeItem('admin_permissions_session');
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <LanguageProvider>
      <AuthProvider>
        <Suspense fallback={null}>{children}</Suspense>
      </AuthProvider>
    </LanguageProvider>
  );
}
