import { useQuery } from '@tanstack/react-query';

import { projectApi } from '@/services/project.service';

export function useProjectDashboard(projectId: string | null) {
  return useQuery({
    queryKey: ['project-dashboard', projectId],
    queryFn: () => projectApi.getDashboard(projectId!),
    enabled: projectId !== null,
  });
}
