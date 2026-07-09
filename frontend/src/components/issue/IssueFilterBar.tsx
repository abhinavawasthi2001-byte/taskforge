'use client';

import { Flex } from 'antd';
import { LayoutList, Rows3, Table2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ISSUE_LIST_FILTERS, ISSUE_SORTS, ISSUE_VIEW_MODES } from '@/types/issue.types';
import type { IssueListFilter, IssueSort, IssueViewMode } from '@/types/issue.types';

const FILTER_LABELS: Record<IssueListFilter, string> = {
  all: 'All Issues',
  my_issues: 'My Issues',
  assigned_to_me: 'Assigned to Me',
  reported_by_me: 'Reported by Me',
  open: 'Open',
  closed: 'Closed',
  completed: 'Completed',
  overdue: 'Overdue',
  blocked: 'Blocked',
  high_priority: 'High Priority',
  recently_updated: 'Recently Updated',
};

const SORT_LABELS: Record<IssueSort, string> = {
  recent_created: 'Newest',
  recent_updated: 'Recently Updated',
  due_date: 'Due Date',
  priority: 'Priority',
  status: 'Status',
  story_points: 'Story Points',
};

const VIEW_ICONS: Record<IssueViewMode, React.ReactNode> = {
  table: <Table2 size={15} />,
  list: <Rows3 size={15} />,
  compact: <LayoutList size={15} />,
};

interface IssueFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  filter: IssueListFilter;
  onFilterChange: (value: IssueListFilter) => void;
  sort: IssueSort;
  onSortChange: (value: IssueSort) => void;
  viewMode: IssueViewMode;
  onViewModeChange: (value: IssueViewMode) => void;
  extra?: React.ReactNode;
}

export function IssueFilterBar({
  search,
  onSearchChange,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  viewMode,
  onViewModeChange,
  extra,
}: IssueFilterBarProps) {
  return (
    <Flex gap={10} wrap align="center" style={{ marginBottom: 16 }}>
      <Input
        placeholder="Search issues…"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        style={{ width: 220 }}
        allowClear
      />
      <Select
        value={filter}
        onChange={onFilterChange}
        style={{ width: 170 }}
        options={ISSUE_LIST_FILTERS.map((value) => ({ value, label: FILTER_LABELS[value] }))}
      />
      <Select
        value={sort}
        onChange={onSortChange}
        style={{ width: 160 }}
        options={ISSUE_SORTS.map((value) => ({ value, label: `Sort: ${SORT_LABELS[value]}` }))}
      />
      <Flex gap={2}>
        {ISSUE_VIEW_MODES.map((mode) => (
          <Button
            key={mode}
            type={viewMode === mode ? 'primary' : 'default'}
            size="small"
            icon={VIEW_ICONS[mode]}
            onClick={() => onViewModeChange(mode)}
          />
        ))}
      </Flex>
      <div style={{ flex: 1 }} />
      {extra}
    </Flex>
  );
}
