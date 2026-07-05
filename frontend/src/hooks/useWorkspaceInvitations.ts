import { useQuery } from '@tanstack/react-query';

import { workspaceApi, type ListInvitationsParams } from '@/services/workspace.service';

export function useWorkspaceInvitations(
  workspaceId: string | null,
  params: ListInvitationsParams = {},
) {
  return useQuery({
    queryKey: ['workspace-invitations', workspaceId, params],
    queryFn: () => workspaceApi.listInvitations(workspaceId!, params),
    enabled: workspaceId !== null,
  });
}
