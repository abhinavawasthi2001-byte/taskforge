import { useQuery } from '@tanstack/react-query';

import { projectApi } from '@/services/project.service';

export function useProjectTemplates() {
  return useQuery({
    queryKey: ['project-templates'],
    queryFn: () => projectApi.listTemplates(),
  });
}
