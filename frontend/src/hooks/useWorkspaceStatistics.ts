import { useQuery } from '@tanstack/react-query';

import { workspaceApi } from '@/services/workspace.service';

export function useWorkspaceStatistics(workspaceId: string | null) {
  return useQuery({
    queryKey: ['workspace-statistics', workspaceId],
    queryFn: () => workspaceApi.getStatistics(workspaceId!),
    enabled: workspaceId !== null,
  });
}
