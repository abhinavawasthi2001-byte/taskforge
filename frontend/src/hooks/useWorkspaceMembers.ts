import { useQuery } from '@tanstack/react-query';

import { workspaceApi, type ListMembersParams } from '@/services/workspace.service';

export function useWorkspaceMembers(workspaceId: string | null, params: ListMembersParams = {}) {
  return useQuery({
    queryKey: ['workspace-members', workspaceId, params],
    queryFn: () => workspaceApi.listMembers(workspaceId!, params),
    enabled: workspaceId !== null,
  });
}
