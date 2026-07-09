import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueTimeLogs(issueId: string | null, limit = 50) {
  return useQuery({
    queryKey: ['issue-time-logs', issueId, limit],
    queryFn: () => issueApi.listTimeLogs(issueId!, { limit }),
    enabled: issueId !== null,
  });
}

export function useRunningTimer(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-running-timer', issueId],
    queryFn: () => issueApi.getRunningTimer(issueId!),
    enabled: issueId !== null,
    refetchInterval: 30_000,
  });
}
