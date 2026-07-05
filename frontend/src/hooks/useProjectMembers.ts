import { useQuery } from '@tanstack/react-query';

import { projectApi, type ListProjectMembersParams } from '@/services/project.service';

export function useProjectMembers(projectId: string | null, params: ListProjectMembersParams = {}) {
  return useQuery({
    queryKey: ['project-members', projectId, params],
    queryFn: () => projectApi.listMembers(projectId!, params),
    enabled: projectId !== null,
  });
}
