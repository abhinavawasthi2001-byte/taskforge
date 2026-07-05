import { useQuery } from '@tanstack/react-query';

import { authApi } from '@/services/auth.service';

export function useSessions() {
  return useQuery({
    queryKey: ['auth-sessions'],
    queryFn: authApi.listSessions,
  });
}
