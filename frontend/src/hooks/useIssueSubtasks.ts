import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/services/issue.service';

export function useIssueSubtasks(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-subtasks', issueId],
    queryFn: () => issueApi.listSubtasks(issueId!),
    enabled: issueId !== null,
  });
}

export function useIssueEpicChildren(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-epic-children', issueId],
    queryFn: () => issueApi.listEpicChildren(issueId!),
    enabled: issueId !== null,
  });
}
