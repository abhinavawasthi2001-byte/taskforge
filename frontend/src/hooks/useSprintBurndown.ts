import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintBurndown(sprintId: string | null) {
  return useQuery({
    queryKey: ['sprint-burndown', sprintId],
    queryFn: () => sprintApi.getBurndown(sprintId!),
    enabled: sprintId !== null,
  });
}
