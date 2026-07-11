import { useQuery } from '@tanstack/react-query';

import { sprintApi } from '@/services/sprint.service';

export function useSprint(sprintId: string | null) {
  return useQuery({
    queryKey: ['sprint', sprintId],
    queryFn: () => sprintApi.getById(sprintId!),
    enabled: sprintId !== null,
  });
}
