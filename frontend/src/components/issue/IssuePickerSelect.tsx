'use client';

import { useMemo, useState } from 'react';

import { Select } from '@/components/ui/Select';
import { useIssues } from '@/hooks/useIssues';
import type { IssueListItem } from '@/types/issue.types';

interface IssuePickerSelectProps {
  workspaceId: string;
  projectId?: string;
  excludeIssueId?: string;
  value?: string;
  onChange: (issueId: string, issue: IssueListItem) => void;
  placeholder?: string;
}

/** Remote-search issue picker (key/title) — shared by the relations/merge/epic/parent pickers so there's one debounce/query implementation instead of four. */
export function IssuePickerSelect({
  workspaceId,
  projectId,
  excludeIssueId,
  value,
  onChange,
  placeholder = 'Search by key or title…',
}: IssuePickerSelectProps) {
  const [search, setSearch] = useState('');
  const { data, isFetching } = useIssues(
    search.trim().length >= 2 ? { workspaceId, projectId, search: search.trim(), limit: 20 } : null,
  );

  const options = useMemo(
    () =>
      (data?.items ?? [])
        .filter((issue) => issue.id !== excludeIssueId)
        .map((issue) => ({ value: issue.id, label: `${issue.key} — ${issue.title}`, issue })),
    [data, excludeIssueId],
  );

  return (
    <Select
      showSearch
      value={value}
      placeholder={placeholder}
      filterOption={false}
      loading={isFetching}
      notFoundContent={search.trim().length < 2 ? 'Type to search…' : 'No issues found'}
      onSearch={setSearch}
      onChange={(issueId: string) => {
        const option = options.find((item) => item.value === issueId);
        if (option) onChange(issueId, option.issue);
      }}
      options={options}
      style={{ width: '100%' }}
    />
  );
}
