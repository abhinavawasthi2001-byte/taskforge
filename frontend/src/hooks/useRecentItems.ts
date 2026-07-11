import { useQuery } from '@tanstack/react-query';

import { searchApi } from '@/services/search.service';
import type { RecentItemEntityType } from '@/types/search.types';

export function useRecentItems(workspaceId: string | null, limit?: number, entityType?: RecentItemEntityType) {
  return useQuery({
    queryKey: ['recent-items', workspaceId, limit, entityType],
    queryFn: () => searchApi.listRecentItems(workspaceId!, limit, entityType),
    enabled: workspaceId !== null,
  });
}
