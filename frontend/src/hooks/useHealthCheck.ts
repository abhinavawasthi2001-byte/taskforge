import { useQuery } from '@tanstack/react-query';

import { fetchHealthStatus } from '@/services/health.service';

/**
 * Exposes backend connectivity status to any component that needs it.
 */
export function useHealthCheck() {
  return useQuery({
    queryKey: ['health'],
    queryFn: fetchHealthStatus,
  });
}
