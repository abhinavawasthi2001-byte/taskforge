import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueChecklists(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-checklists', issueId],
    queryFn: () => issueApi.listChecklists(issueId!),
    enabled: issueId !== null,
  });
}
