import { useQuery } from '@tanstack/react-query';

import { workspaceApi } from '@/services/workspace.service';

export function useWorkspace(id: string | null) {
  return useQuery({
    queryKey: ['workspace', id],
    queryFn: () => workspaceApi.getById(id!),
    enabled: id !== null,
  });
}
