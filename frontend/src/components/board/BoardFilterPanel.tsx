'use client';

import { Checkbox, Flex } from 'antd';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { MultiSelect } from '@/components/ui/MultiSelect';
import type { BoardFilterCriteria } from '@/types/board.types';
import { ISSUE_TYPES } from '@/types/project.types';
import type { IssueType, ProjectLabel, ProjectPriority, ProjectStatusItem } from '@/types/project.types';
import type { UserSummary } from '@/types/issue.types';

interface BoardFilterPanelProps {
  open: boolean;
  onClose: () => void;
  criteria: BoardFilterCriteria;
  onChange: (criteria: BoardFilterCriteria) => void;
  members: UserSummary[];
  statuses: ProjectStatusItem[];
  priorities: ProjectPriority[];
  labels: ProjectLabel[];
  onSaveAsFilter: (name: string) => void;
}

/**
 * Epic/Sprint filters from the spec's "BOARD FILTERS" list are
 * deliberately omitted here — Sprint has no data model at all until
 * Phase 7, and Epic has no dedicated "list this project's epics" query
 * yet, so rendering either would be a dropdown with no real options.
 * `BoardFilterCriteria.epicIds`/`sprintIds` stay wired through in the
 * type/schema for forward-compatibility, the same way `Issue.sprintId`
 * was pre-wired in Phase 5.
 */
export function BoardFilterPanel({
  open,
  onClose,
  criteria,
  onChange,
  members,
  statuses,
  priorities,
  labels,
  onSaveAsFilter,
}: BoardFilterPanelProps) {
  const [saveName, setSaveName] = useState('');

  return (
    <Drawer title="Filter board" open={open} onClose={onClose} width={360}>
      <Flex vertical gap={4}>
        <FormItem label="Assignee">
          <MultiSelect
            value={criteria.assigneeIds ?? []}
            onChange={(assigneeIds) => onChange({ ...criteria, assigneeIds })}
            options={members.map((member) => ({
              value: member.id,
              label: `${member.firstName} ${member.lastName}`,
            }))}
            placeholder="Anyone"
          />
        </FormItem>
        <FormItem label="Reporter">
          <MultiSelect
            value={criteria.reporterIds ?? []}
            onChange={(reporterIds) => onChange({ ...criteria, reporterIds })}
            options={members.map((member) => ({
              value: member.id,
              label: `${member.firstName} ${member.lastName}`,
            }))}
            placeholder="Anyone"
          />
        </FormItem>
        <FormItem label="Status">
          <MultiSelect
            value={criteria.statusIds ?? []}
            onChange={(statusIds) => onChange({ ...criteria, statusIds })}
            options={statuses.map((status) => ({ value: status.id, label: status.name }))}
            placeholder="Any status"
          />
        </FormItem>
        <FormItem label="Priority">
          <MultiSelect
            value={criteria.priorityIds ?? []}
            onChange={(priorityIds) => onChange({ ...criteria, priorityIds })}
            options={priorities.map((priority) => ({ value: priority.id, label: priority.name }))}
            placeholder="Any priority"
          />
        </FormItem>
        <FormItem label="Labels">
          <MultiSelect
            value={criteria.labelIds ?? []}
            onChange={(labelIds) => onChange({ ...criteria, labelIds })}
            options={labels.map((label) => ({ value: label.id, label: label.name }))}
            placeholder="Any label"
          />
        </FormItem>
        <FormItem label="Issue type">
          <MultiSelect<IssueType>
            value={criteria.types ?? []}
            onChange={(types) => onChange({ ...criteria, types })}
            options={ISSUE_TYPES.map((type) => ({ value: type, label: type }))}
            placeholder="Any type"
          />
        </FormItem>
        <Checkbox
          checked={criteria.overdue ?? false}
          onChange={(event) => onChange({ ...criteria, overdue: event.target.checked })}
        >
          Overdue only
        </Checkbox>

        <div style={{ marginTop: 16, borderTop: '1px solid var(--tf-color-border)', paddingTop: 16 }}>
          <FormItem label="Save current filters as">
            <Flex gap={8}>
              <Input
                value={saveName}
                onChange={(event) => setSaveName(event.target.value)}
                placeholder="Filter name"
              />
              <Button
                disabled={!saveName.trim()}
                onClick={() => {
                  onSaveAsFilter(saveName.trim());
                  setSaveName('');
                }}
              >
                Save
              </Button>
            </Flex>
          </FormItem>
        </div>
      </Flex>
    </Drawer>
  );
}
