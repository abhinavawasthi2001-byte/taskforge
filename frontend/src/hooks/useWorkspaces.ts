import { useQuery } from '@tanstack/react-query';

import { workspaceApi, type ListWorkspacesParams } from '@/services/workspace.service';

export function useWorkspaces(params: ListWorkspacesParams = {}) {
  return useQuery({
    queryKey: ['workspaces', params],
    queryFn: () => workspaceApi.list(params),
  });
}
