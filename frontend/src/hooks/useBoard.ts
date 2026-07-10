import { useQuery } from '@tanstack/react-query';

import { boardApi } from '@/services/board.service';

/** The full Kanban fetch — board + columns hydrated with cards. */
export function useBoard(boardId: string | null) {
  return useQuery({
    queryKey: ['board', boardId],
    queryFn: () => boardApi.getById(boardId!),
    enabled: boardId !== null,
  });
}
