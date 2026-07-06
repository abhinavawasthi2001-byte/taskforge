import { useQuery } from '@tanstack/react-query';

import { authApi } from '@/services/auth.service';

export function useMe() {
  return useQuery({
    queryKey: ['auth-me'],
    queryFn: authApi.getMe,
  });
}
