import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintGoals(sprintId: string | null) {
  return useQuery({
    queryKey: ['sprint-goals', sprintId],
    queryFn: () => sprintApi.listGoals(sprintId!),
    enabled: sprintId !== null,
  });
}
