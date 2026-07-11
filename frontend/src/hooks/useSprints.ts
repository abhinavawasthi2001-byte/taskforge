import { useQuery } from '@tanstack/react-query';

import { sprintApi, type ListSprintsParams } from '@/services/sprint.service';

export function useSprints(params: ListSprintsParams | null) {
  return useQuery({
    queryKey: ['sprints', params?.boardId, params?.status, params?.includeArchived],
    queryFn: () => sprintApi.list(params!),
    enabled: params !== null,
  });
}
