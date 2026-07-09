import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueAttachments(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-attachments', issueId],
    queryFn: () => issueApi.listAttachments(issueId!),
    enabled: issueId !== null,
  });
}
