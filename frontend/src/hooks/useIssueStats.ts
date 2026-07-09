import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueStats(projectId: string | null) {
  return useQuery({
    queryKey: ['issue-stats', projectId],
    queryFn: () => issueApi.getStats(projectId!),
    enabled: projectId !== null,
  });
}
