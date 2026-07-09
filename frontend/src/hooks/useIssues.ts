import { useQuery } from '@tanstack/react-query';

import { issueApi, type ListIssuesParams } from '@/services/issue.service';

export function useIssues(params: ListIssuesParams | null) {
  return useQuery({
    queryKey: ['issues', params],
    queryFn: () => issueApi.list(params!),
    enabled: params !== null,
  });
}
