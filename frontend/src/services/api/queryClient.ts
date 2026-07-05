import { QueryClient } from '@tanstack/react-query';

/**
 * Single TanStack Query client instance shared by the whole app.
 * Defaults favor fewer unnecessary network calls; individual queries
 * can override these per-call when needed.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
