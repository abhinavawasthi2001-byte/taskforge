import { useQuery } from '@tanstack/react-query';

import { boardApi } from '@/services/board.service';

export function useBoardActivity(boardId: string | null) {
  return useQuery({
    queryKey: ['board-activity', boardId],
    queryFn: () => boardApi.listActivity(boardId!),
    enabled: boardId !== null,
  });
}
