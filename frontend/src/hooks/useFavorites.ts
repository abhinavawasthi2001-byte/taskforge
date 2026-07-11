import { useQuery } from '@tanstack/react-query';

import { favoriteApi } from '@/services/favorite.service';
import type { FavoritableEntityType } from '@/types/search.types';

export function useFavorites(entityType?: FavoritableEntityType) {
  return useQuery({
    queryKey: ['favorites', entityType],
    queryFn: () => favoriteApi.list(entityType),
  });
}
