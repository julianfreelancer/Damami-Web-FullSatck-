'use client';

import { Navigate } from '@/lib/router';

// Old SPA behaviour: any unknown URL falls back to /information.
export default function NotFound() {
  return <Navigate to="/information" replace />;
}
