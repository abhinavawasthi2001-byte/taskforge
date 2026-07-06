'use client';

import React from 'react';
import { Select, Space, Button } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { projectApi } from '@/services/project.service';
import type { BoardFilterParams } from '@/types/board.types';

interface BoardFiltersProps {
  projectId: string;
  filters: BoardFilterParams;
  onFiltersChange: (filters: BoardFilterParams) => void;
}

export default function BoardFilters({
  projectId,
  filters,
  onFiltersChange,
}: BoardFiltersProps) {
  // Fetch members
  const { data: membersPage } = useQuery({
    queryKey: ['project-members', projectId],
    queryFn: () => projectApi.listMembers(projectId, { limit: 100 }),
    enabled: !!projectId,
  });

  // Fetch priorities
  const { data: priorities } = useQuery({
    queryKey: ['project-priorities', projectId],
    queryFn: () => projectApi.listPriorities(projectId),
    enabled: !!projectId,
  });

  // Fetch labels
  const { data: labels } = useQuery({
    queryKey: ['project-labels', projectId],
    queryFn: () => projectApi.listLabels(projectId),
    enabled: !!projectId,
  });

  const memberOptions = (membersPage?.items ?? []).map((m) => ({
    value: m.user.id,
    label: `${m.user.firstName} ${m.user.lastName}`,
  }));

  const priorityOptions = (priorities ?? []).map((p) => ({
    value: p.id,
    label: p.name,
  }));

  const labelOptions = (labels ?? []).map((l) => ({
    value: l.id,
    label: l.name,
  }));

  const handleClearAll = () => {
    onFiltersChange({
      search: filters.search,
      swimlaneBy: filters.swimlaneBy,
      assigneeIds: [],
      priorityIds: [],
      labelIds: [],
    });
  };

  const hasFilters =
    (filters.assigneeIds?.length ?? 0) > 0 ||
    (filters.priorityIds?.length ?? 0) > 0 ||
    (filters.labelIds?.length ?? 0) > 0;

  return (
    <div className="board-filters-panel" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
      <Select
        mode="multiple"
        placeholder="Assignee"
        maxTagCount="responsive"
        style={{ minWidth: 150 }}
        value={filters.assigneeIds ?? []}
        onChange={(val) => onFiltersChange({ ...filters, assigneeIds: val })}
        options={memberOptions}
        size="small"
        allowClear
      />

      <Select
        mode="multiple"
        placeholder="Priority"
        maxTagCount="responsive"
        style={{ minWidth: 120 }}
        value={filters.priorityIds ?? []}
        onChange={(val) => onFiltersChange({ ...filters, priorityIds: val })}
        options={priorityOptions}
        size="small"
        allowClear
      />

      <Select
        mode="multiple"
        placeholder="Labels"
        maxTagCount="responsive"
        style={{ minWidth: 150 }}
        value={filters.labelIds ?? []}
        onChange={(val) => onFiltersChange({ ...filters, labelIds: val })}
        options={labelOptions}
        size="small"
        allowClear
      />

      {hasFilters && (
        <Button size="small" type="link" onClick={handleClearAll} style={{ padding: 0 }}>
          Clear all
        </Button>
      )}
    </div>
  );
}
