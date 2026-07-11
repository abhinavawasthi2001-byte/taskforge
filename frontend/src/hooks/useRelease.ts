import { useQuery } from '@tanstack/react-query';

import { releaseApi } from '@/services/release.service';

export function useRelease(releaseId: string | null) {
  return useQuery({
    queryKey: ['release', releaseId],
    queryFn: () => releaseApi.getById(releaseId!),
    enabled: releaseId !== null,
  });
}
