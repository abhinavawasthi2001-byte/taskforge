import { useQuery } from '@tanstack/react-query';

import { releaseApi, type ListReleasesParams } from '@/services/release.service';

export function useReleases(params: ListReleasesParams | null) {
  return useQuery({
    queryKey: ['releases', params?.projectId, params?.status, params?.cursor],
    queryFn: () => releaseApi.list(params!),
    enabled: params !== null,
  });
}
