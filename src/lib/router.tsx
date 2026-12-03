'use client';

/**
 * Thin compatibility layer so the existing pages/components keep their
 * `react-router-dom` style code (useNavigate, NavLink, useSearchParams...)
 * while running on the Next.js App Router. Only the import path changed.
 */
import Link from 'next/link';
import {
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
} from 'next/navigation';
import { useCallback, useEffect, type AnchorHTMLAttributes, type ReactNode } from 'react';

export { useParams } from 'next/navigation';

type NavigateOptions = { replace?: boolean };

export const useNavigate = () => {
  const router = useRouter();
  return useCallback(
    (to: string | number, options?: NavigateOptions) => {
      if (typeof to === 'number') {
        if (to < 0) router.back();
        else if (to > 0) router.forward();
        return;
      }
      if (options?.replace) router.replace(to);
      else router.push(to);
    },
    [router],
  );
};

/** Returns `[searchParams, setSearchParams]` like react-router's hook. */
export const useSearchParams = () => {
  const params = useNextSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const setSearchParams = useCallback(
    (next: URLSearchParams | Record<string, string>) => {
      const qs = new URLSearchParams(next as Record<string, string>).toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    },
    [router, pathname],
  );
  return [params, setSearchParams] as const;
};

type NavLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'href'> & {
  to: string;
  end?: boolean;
  className?: string | ((state: { isActive: boolean }) => string);
  children?: ReactNode;
};

export const NavLink = ({ to, end, className, children, ...rest }: NavLinkProps) => {
  const pathname = usePathname() ?? '';
  const isActive = end
    ? pathname === to
    : pathname === to || pathname.startsWith(to.endsWith('/') ? to : `${to}/`);
  return (
    <Link
      href={to}
      className={typeof className === 'function' ? className({ isActive }) : className}
      aria-current={isActive ? 'page' : undefined}
      {...rest}
    >
      {children}
    </Link>
  );
};

/** Renders nothing and redirects (client-side), like react-router's <Navigate replace />. */
export const Navigate = ({ to }: { to: string; replace?: boolean }) => {
  const router = useRouter();
  useEffect(() => {
    router.replace(to);
  }, [router, to]);
  return null;
};
