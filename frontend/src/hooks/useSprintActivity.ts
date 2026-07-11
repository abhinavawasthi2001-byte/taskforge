import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintActivity(sprintId: string | null, limit?: number) {
  return useQuery({
    queryKey: ['sprint-activity', sprintId, limit],
    queryFn: () => sprintApi.listActivity(sprintId!, limit),
    enabled: sprintId !== null,
  });
}
