import { useQuery } from '@tanstack/react-query';

import { boardApi } from '@/services/board.service';

/**
 * The backend's backlog fetch is a single bounded page (no deep cursor
 * pagination — see `board.service.ts#listBacklog`'s doc comment), so
 * unlike the Issues list this hook needs no "Load more" companion state.
 */
export function useBoardBacklog(boardId: string | null, search: string) {
  return useQuery({
    queryKey: ['board-backlog', boardId, search],
    queryFn: () => boardApi.getBacklog(boardId!, { search: search || undefined }),
    enabled: boardId !== null,
  });
}
