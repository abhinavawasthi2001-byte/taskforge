'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { AuthLoadingScreen } from '@/components/auth/AuthLoadingScreen';
import { ROUTES } from '@/constants/routes.constants';
import { useAuth } from '@/contexts/AuthContext';

interface PublicRouteProps {
  children: ReactNode;
}

/**
 * Inverse of ProtectedRoute for /login, /register, etc. — a signed-in
 * user landing here is bounced to the dashboard (or the `next` param
 * captured when they were originally redirected to login).
 */
export function PublicRoute({ children }: PublicRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      const next = searchParams.get('next');
      router.replace(next && next.startsWith('/') ? next : ROUTES.DASHBOARD);
    }
  }, [isLoading, isAuthenticated, router, searchParams]);

  if (isLoading || isAuthenticated) {
    return <AuthLoadingScreen />;
  }

  return <>{children}</>;
}
