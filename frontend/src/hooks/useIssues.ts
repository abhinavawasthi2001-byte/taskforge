import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { issueApi, type ListIssuesParams } from '@/services/issue.service';

export function useIssues(params: ListIssuesParams | null) {
  return useQuery({
    queryKey: ['issues', params],
    queryFn: () => issueApi.list(params!),
    enabled: params !== null,
  });
}

export function useIssue(id: string | null) {
  return useQuery({
    queryKey: ['issue', id],
    queryFn: () => issueApi.get(id!),
    enabled: id !== null && id !== '',
  });
}

export function useIssueComments(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-comments', issueId],
    queryFn: () => issueApi.listComments(issueId!),
    enabled: issueId !== null && issueId !== '',
  });
}

export function useIssueAttachments(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-attachments', issueId],
    queryFn: () => issueApi.listAttachments(issueId!),
    enabled: issueId !== null && issueId !== '',
  });
}

export function useIssueWatchers(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-watchers', issueId],
    queryFn: () => issueApi.listWatchers(issueId!),
    enabled: issueId !== null && issueId !== '',
  });
}

export function useIssueChecklist(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-checklist', issueId],
    queryFn: () => issueApi.listChecklist(issueId!),
    enabled: issueId !== null && issueId !== '',
  });
}

export function useIssueTimeLogs(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-timelogs', issueId],
    queryFn: () => issueApi.listTimeLogs(issueId!),
    enabled: issueId !== null && issueId !== '',
  });
}

export function useIssueActivity(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-activity', issueId],
    queryFn: () => issueApi.listActivity(issueId!),
    enabled: issueId !== null && issueId !== '',
  });
}

export function useIssueHistory(issueId: string | null) {
  return useQuery({
    queryKey: ['issue-history', issueId],
    queryFn: () => issueApi.listHistory(issueId!),
    enabled: issueId !== null && issueId !== '',
  });
}

// Mutations helpers
export function useCreateIssueMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: issueApi.create,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}

export function useUpdateIssueMutation(issueId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: Parameters<typeof issueApi.update>[1]) => issueApi.update(issueId, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}
