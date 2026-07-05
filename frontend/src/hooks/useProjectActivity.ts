import { useQuery } from '@tanstack/react-query';

import { projectApi } from '@/services/project.service';

export function useProjectActivity(projectId: string | null, limit = 10) {
  return useQuery({
    queryKey: ['project-activity', projectId, limit],
    queryFn: () => projectApi.getActivity(projectId!, limit),
    enabled: projectId !== null,
  });
}
