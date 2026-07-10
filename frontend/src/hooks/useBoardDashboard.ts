import { useQuery } from '@tanstack/react-query';

import { boardApi } from '@/services/board.service';

export function useBoardDashboard(boardId: string | null) {
  return useQuery({
    queryKey: ['board-dashboard', boardId],
    queryFn: () => boardApi.getDashboard(boardId!),
    enabled: boardId !== null,
  });
}
