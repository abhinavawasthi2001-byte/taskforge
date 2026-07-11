import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintStandups(sprintId: string | null, date?: string) {
  return useQuery({
    queryKey: ['sprint-standups', sprintId, date],
    queryFn: () => sprintApi.listStandups(sprintId!, date),
    enabled: sprintId !== null,
  });
}
