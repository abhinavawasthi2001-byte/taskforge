import { useQuery } from '@tanstack/react-query';

import { searchApi } from '@/services/search.service';

export function useRecentSearches(limit?: number) {
  return useQuery({
    queryKey: ['recent-searches', limit],
    queryFn: () => searchApi.listRecentSearches(limit),
  });
}
