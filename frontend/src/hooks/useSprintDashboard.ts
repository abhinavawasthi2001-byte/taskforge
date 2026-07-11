import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprintDashboard(sprintId: string | null) {
  return useQuery({
    queryKey: ['sprint-dashboard', sprintId],
    queryFn: () => sprintApi.getDashboard(sprintId!),
    enabled: sprintId !== null,
  });
}
