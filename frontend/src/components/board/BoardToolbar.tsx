'use client';

import { Flex } from 'antd';
import { CalendarClock, CheckSquare, Filter, GanttChartSquare, LayoutGrid, List, Table2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Select';
import { Tooltip } from '@/components/ui/Tooltip';
import {
  CARD_DENSITY_MODES,
  SWIMLANE_MODES,
  type CardDensityMode,
  type SwimlaneMode,
} from '@/types/board.types';

/** `calendar`/`timeline` are rendered as disabled, explicit placeholders in the view switcher — never selectable, matching the spec's own "(Placeholder)" annotation for these two views. */
export type BoardViewMode = 'kanban' | 'list' | 'table' | 'calendar' | 'timeline';

const SWIMLANE_LABELS: Record<SwimlaneMode, string> = {
  none: 'No swimlanes',
  assignee: 'By Assignee',
  priority: 'By Priority',
  epic: 'By Epic',
  type: 'By Issue Type',
  label: 'By Label',
};

const DENSITY_LABELS: Record<CardDensityMode, string> = {
  compact: 'Compact',
  detailed: 'Detailed',
  large: 'Large',
};

interface BoardToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  viewMode: BoardViewMode;
  onViewModeChange: (mode: BoardViewMode) => void;
  swimlane: SwimlaneMode;
  onSwimlaneChange: (mode: SwimlaneMode) => void;
  density: CardDensityMode;
  onDensityChange: (mode: CardDensityMode) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  selectionActive: boolean;
  onToggleSelection: () => void;
}

/** The spec's "Board Views" list includes Calendar/Timeline — both explicit placeholders (disabled here, not silently omitted), matching the spec's own "(Placeholder)" annotation. */
export function BoardToolbar({
  search,
  onSearchChange,
  viewMode,
  onViewModeChange,
  swimlane,
  onSwimlaneChange,
  density,
  onDensityChange,
  activeFilterCount,
  onOpenFilters,
  selectionActive,
  onToggleSelection,
}: BoardToolbarProps) {
  return (
    <Flex gap={10} wrap align="center" style={{ marginBottom: 12 }}>
      <Input
        placeholder="Search this board…"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        style={{ width: 220 }}
        allowClear
      />
      <Button icon={<Filter size={14} />} onClick={onOpenFilters}>
        Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
      </Button>
      {viewMode === 'kanban' && (
        <Select<SwimlaneMode>
          value={swimlane}
          onChange={onSwimlaneChange}
          style={{ width: 160 }}
          options={SWIMLANE_MODES.map((mode) => ({ value: mode, label: SWIMLANE_LABELS[mode] }))}
        />
      )}
      {viewMode === 'kanban' && (
        <Select<CardDensityMode>
          value={density}
          onChange={onDensityChange}
          style={{ width: 130 }}
          options={CARD_DENSITY_MODES.map((mode) => ({ value: mode, label: DENSITY_LABELS[mode] }))}
        />
      )}
      <Tooltip title={selectionActive ? 'Exit multi-select' : 'Select multiple cards'}>
        <Button
          type={selectionActive ? 'primary' : 'default'}
          icon={<CheckSquare size={14} />}
          onClick={onToggleSelection}
        />
      </Tooltip>

      <div style={{ flex: 1 }} />

      <Segmented<BoardViewMode>
        value={viewMode}
        onChange={onViewModeChange}
        options={[
          { value: 'kanban', icon: <LayoutGrid size={15} /> },
          { value: 'list', icon: <List size={15} /> },
          { value: 'table', icon: <Table2 size={15} /> },
          { value: 'calendar', icon: <CalendarClock size={15} />, disabled: true },
          { value: 'timeline', icon: <GanttChartSquare size={15} />, disabled: true },
        ]}
      />
    </Flex>
  );
}
