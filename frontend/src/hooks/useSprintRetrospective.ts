import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintRetrospective(sprintId: string | null) {
  return useQuery({
    queryKey: ['sprint-retrospective', sprintId],
    queryFn: () => sprintApi.getRetrospective(sprintId!),
    enabled: sprintId !== null,
  });
}
