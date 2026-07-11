import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintPlanning(sprintId: string | null) {
  return useQuery({
    queryKey: ['sprint-planning', sprintId],
    queryFn: () => sprintApi.getPlanningData(sprintId!),
    enabled: sprintId !== null,
  });
}
