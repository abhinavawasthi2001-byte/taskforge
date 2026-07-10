import { useQuery } from '@tanstack/react-query';

import { boardApi } from '@/services/board.service';

export function useBoardFilters(boardId: string | null) {
  return useQuery({
    queryKey: ['board-filters', boardId],
    queryFn: () => boardApi.listFilters(boardId!),
    enabled: boardId !== null,
  });
}
