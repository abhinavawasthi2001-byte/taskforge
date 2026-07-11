import { useQuery } from '@tanstack/react-query';

import { pinnedItemApi } from '@/services/pinnedItem.service';
import type { PinnableEntityType } from '@/types/search.types';

export function usePinnedItems(entityType?: PinnableEntityType) {
  return useQuery({
    queryKey: ['pinned-items', entityType],
    queryFn: () => pinnedItemApi.list(entityType),
  });
}
