import { useQuery } from '@tanstack/react-query';

import { projectApi } from '@/services/project.service';

export function useProjectVersions(projectId: string | null) {
  return useQuery({
    queryKey: ['project-versions', projectId],
    queryFn: () => projectApi.listVersions(projectId!),
    enabled: projectId !== null,
  });
}
