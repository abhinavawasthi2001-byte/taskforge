import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueComments(issueId: string | null, limit = 50) {
  return useQuery({
    queryKey: ['issue-comments', issueId, limit],
    queryFn: () => issueApi.listComments(issueId!, { limit }),
    enabled: issueId !== null,
  });
}
