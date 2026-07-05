'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import type { ReactNode } from 'react';

import { queryClient } from '@/services/api/queryClient';

interface QueryProviderProps {
  children: ReactNode;
}

/**
 * Wires the shared TanStack Query client into the React tree.
 * Kept isolated from AppProviders so the query client can be tested
 * or swapped independently of other providers.
 */
export function QueryProvider({ children }: QueryProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
