import { useQuery } from '@tanstack/react-query';

import { projectApi } from '@/services/project.service';

export function useProjectStatuses(projectId: string | null) {
  return useQuery({
    queryKey: ['project-statuses', projectId],
    queryFn: () => projectApi.listStatuses(projectId!),
    enabled: projectId !== null,
  });
}
