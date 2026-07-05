'use client';

import { Suspense, type ReactNode } from 'react';

import { PublicRoute } from '@/components/auth/PublicRoute';
import { Loader } from '@/components/ui/Loader';

/**
 * Route group for public auth pages (/login, /register, /forgot-password,
 * /reset-password). PublicRoute bounces already-signed-in users to the
 * dashboard. Suspense is required because PublicRoute reads search params.
 */
export default function AuthGroupLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Loader fullScreen />}>
      <PublicRoute>{children}</PublicRoute>
    </Suspense>
  );
}
