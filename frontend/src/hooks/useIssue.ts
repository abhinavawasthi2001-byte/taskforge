import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssue(issueId: string | null) {
  return useQuery({
    queryKey: ['issue', issueId],
    queryFn: () => issueApi.getById(issueId!),
    enabled: issueId !== null,
  });
}
