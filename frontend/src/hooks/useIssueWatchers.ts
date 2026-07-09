import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueWatchers(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-watchers', issueId],
    queryFn: () => issueApi.listWatchers(issueId!),
    enabled: issueId !== null,
  });
}
