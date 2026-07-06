'use client';

import React from 'react';
import { Button, Input, Select, Space, Tooltip, Dropdown, Badge } from 'antd';
import {
  Search,
  SlidersHorizontal,
  RefreshCw,
  LayoutGrid,
  List,
  Table2,
  ChevronDown,
} from 'lucide-react';
import type { BoardViewMode, SwimlanGroupBy, BoardFilterParams } from '@/types/board.types';

interface BoardToolbarProps {
  viewMode: BoardViewMode;
  onViewModeChange: (mode: BoardViewMode) => void;
  filters: BoardFilterParams;
  onFiltersChange: (filters: BoardFilterParams) => void;
  onRefresh: () => void;
  swimlaneBy: SwimlanGroupBy;
  onSwimlaneChange: (by: SwimlanGroupBy) => void;
  compact: boolean;
  onCompactChange: (compact: boolean) => void;
}

const VIEW_MODES: { key: BoardViewMode; icon: React.ReactNode; label: string }[] = [
  { key: 'kanban', icon: <LayoutGrid size={15} />, label: 'Board' },
  { key: 'list', icon: <List size={15} />, label: 'List' },
  { key: 'table', icon: <Table2 size={15} />, label: 'Table' },
  { key: 'backlog', icon: <span style={{ fontSize: 13 }}>≡</span>, label: 'Backlog' },
];

const SWIMLANE_OPTIONS: { value: SwimlanGroupBy; label: string }[] = [
  { value: 'none', label: 'No grouping' },
  { value: 'assignee', label: 'By Assignee' },
  { value: 'priority', label: 'By Priority' },
  { value: 'epic', label: 'By Epic' },
  { value: 'label', label: 'By Label' },
];

export default function BoardToolbar({
  viewMode,
  onViewModeChange,
  filters,
  onFiltersChange,
  onRefresh,
  swimlaneBy,
  onSwimlaneChange,
  compact,
  onCompactChange,
}: BoardToolbarProps) {
  const hasActiveFilters =
    (filters.assigneeIds?.length ?? 0) > 0 ||
    (filters.priorityIds?.length ?? 0) > 0 ||
    (filters.labelIds?.length ?? 0) > 0 ||
    !!filters.search;

  return (
    <div className="board-toolbar">
      {/* View mode switcher */}
      <div className="board-toolbar__views">
        {VIEW_MODES.map((vm) => (
          <Tooltip key={vm.key} title={vm.label}>
            <button
              className={`board-toolbar__view-btn${viewMode === vm.key ? ' board-toolbar__view-btn--active' : ''}`}
              onClick={() => onViewModeChange(vm.key)}
            >
              {vm.icon}
              <span>{vm.label}</span>
            </button>
          </Tooltip>
        ))}
      </div>

      <div className="board-toolbar__divider" />

      {/* Search */}
      <Input
        prefix={<Search size={13} style={{ color: '#64748b' }} />}
        placeholder="Search issues…"
        value={filters.search ?? ''}
        onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
        allowClear
        style={{ width: 220 }}
        size="small"
        className="board-toolbar__search"
      />

      {/* Swimlane grouping */}
      {viewMode === 'kanban' && (
        <Select
          size="small"
          value={swimlaneBy}
          onChange={onSwimlaneChange}
          style={{ width: 140 }}
          options={SWIMLANE_OPTIONS}
          suffixIcon={<ChevronDown size={12} />}
        />
      )}

      {/* Filters button */}
      <Badge dot={hasActiveFilters} offset={[-2, 2]} color="#6366f1">
        <Button
          size="small"
          icon={<SlidersHorizontal size={13} />}
          style={{ color: hasActiveFilters ? '#6366f1' : undefined }}
        >
          Filters
        </Button>
      </Badge>

      {/* Compact toggle */}
      {viewMode === 'kanban' && (
        <Tooltip title={compact ? 'Detailed view' : 'Compact view'}>
          <Button
            size="small"
            onClick={() => onCompactChange(!compact)}
            type={compact ? 'primary' : 'default'}
          >
            {compact ? 'Compact' : 'Detailed'}
          </Button>
        </Tooltip>
      )}

      <div style={{ flex: 1 }} />

      {/* Refresh */}
      <Tooltip title="Refresh board">
        <Button size="small" icon={<RefreshCw size={13} />} onClick={onRefresh} />
      </Tooltip>
    </div>
  );
}
