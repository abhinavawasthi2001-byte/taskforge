import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueActivity(issueId: string | null, limit = 50) {
  return useQuery({
    queryKey: ['issue-activity', issueId, limit],
    queryFn: () => issueApi.listActivity(issueId!, { limit }),
    enabled: issueId !== null,
  });
}

export function useIssueHistory(issueId: string | null, limit = 50) {
  return useQuery({
    queryKey: ['issue-history', issueId, limit],
    queryFn: () => issueApi.listHistory(issueId!, { limit }),
    enabled: issueId !== null,
  });
}
