import { useQuery } from '@tanstack/react-query';

import { projectApi, type ListProjectsParams } from '@/services/project.service';

export function useProjects(params: ListProjectsParams | null) {
  return useQuery({
    queryKey: ['projects', params],
    queryFn: () => projectApi.list(params!),
    enabled: params !== null,
  });
}
