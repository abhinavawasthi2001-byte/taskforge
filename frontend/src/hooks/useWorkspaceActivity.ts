import { useQuery } from '@tanstack/react-query';

import { workspaceApi } from '@/services/workspace.service';

export function useWorkspaceActivity(workspaceId: string | null, limit = 10) {
  return useQuery({
    queryKey: ['workspace-activity', workspaceId, limit],
    queryFn: () => workspaceApi.getActivity(workspaceId!, limit),
    enabled: workspaceId !== null,
  });
}
