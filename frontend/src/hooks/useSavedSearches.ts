import { useQuery } from '@tanstack/react-query';

import { searchApi } from '@/services/search.service';

export function useSavedSearches(workspaceId: string | null) {
  return useQuery({
    queryKey: ['saved-searches', workspaceId],
    queryFn: () => searchApi.listSavedSearches(workspaceId!),
    enabled: workspaceId !== null,
  });
}
