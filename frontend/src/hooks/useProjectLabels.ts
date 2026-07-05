import { useQuery } from '@tanstack/react-query';

import { projectApi } from '@/services/project.service';

export function useProjectLabels(projectId: string | null) {
  return useQuery({
    queryKey: ['project-labels', projectId],
    queryFn: () => projectApi.listLabels(projectId!),
    enabled: projectId !== null,
  });
}
