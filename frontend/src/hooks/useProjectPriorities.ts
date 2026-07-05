import { useQuery } from '@tanstack/react-query';

import { projectApi } from '@/services/project.service';

export function useProjectPriorities(projectId: string | null) {
  return useQuery({
    queryKey: ['project-priorities', projectId],
    queryFn: () => projectApi.listPriorities(projectId!),
    enabled: projectId !== null,
  });
}
