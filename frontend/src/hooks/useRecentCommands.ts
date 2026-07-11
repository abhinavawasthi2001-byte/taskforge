import { useQuery } from '@tanstack/react-query';

import { searchApi } from '@/services/search.service';

export function useRecentCommands(limit?: number) {
  return useQuery({
    queryKey: ['recent-commands', limit],
    queryFn: () => searchApi.listRecentCommands(limit),
  });
}
