import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintBurnup(sprintId: string | null) {
  return useQuery({
    queryKey: ['sprint-burnup', sprintId],
    queryFn: () => sprintApi.getBurnup(sprintId!),
    enabled: sprintId !== null,
  });
}
