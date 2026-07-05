import { useQuery } from '@tanstack/react-query';

import { projectApi } from '@/services/project.service';

export function useProject(id: string | null) {
  return useQuery({
    queryKey: ['project', id],
    queryFn: () => projectApi.getById(id!),
    enabled: id !== null,
  });
}
