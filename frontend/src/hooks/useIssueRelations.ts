import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueRelations(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-relations', issueId],
    queryFn: () => issueApi.listRelations(issueId!),
    enabled: issueId !== null,
  });
}
