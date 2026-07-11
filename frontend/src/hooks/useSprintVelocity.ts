import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintVelocity(sprintId: string | null) {
  return useQuery({
    queryKey: ['sprint-velocity', sprintId],
    queryFn: () => sprintApi.getVelocity(sprintId!),
    enabled: sprintId !== null,
  });
}
