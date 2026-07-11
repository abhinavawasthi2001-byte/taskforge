'use client';

import { Flex, InputNumber, Typography } from 'antd';
import dayjs from 'dayjs';

import { DatePicker } from '@/components/ui/DatePicker';
import { MultiSelect } from '@/components/ui/MultiSelect';
import { Select } from '@/components/ui/Select';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { issueApi } from '@/services/issue.service';
import type { Issue } from '@/types/issue.types';
import { ISSUE_REPRODUCIBILITIES, ISSUE_SEVERITIES } from '@/types/issue.types';
import type { ProjectLabel, ProjectPriority, ProjectStatusItem } from '@/types/project.types';

interface IssueSidebarFieldsProps {
  issue: Issue;
  projectId: string;
  statuses: ProjectStatusItem[];
  priorities: ProjectPriority[];
  labels: ProjectLabel[];
  canEdit: boolean;
  onChanged: () => void;
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Flex vertical gap={4}>
      <Typography.Text
        type="secondary"
        style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.3 }}
      >
        {label}
      </Typography.Text>
      {children}
    </Flex>
  );
}

/** Every inline-editable sidebar field on the Issue Detail page — each `Select`/`DatePicker`/`InputNumber` calls `issueApi.update` directly on change (this app's established "simple async function" convention for mutations, see frontend/CLAUDE.md). */
export function IssueSidebarFields({
  issue,
  projectId,
  statuses,
  priorities,
  labels,
  canEdit,
  onChanged,
}: IssueSidebarFieldsProps) {
  const { data: membersPage } = useProjectMembers(projectId, { limit: 100 });
  const members = membersPage?.items ?? [];

  const update = async (values: Parameters<typeof issueApi.update>[1]) => {
    await issueApi.update(issue.id, values);
    onChanged();
  };

  return (
    <Flex vertical gap={16}>
      <FieldRow label="Status">
        <Select
          disabled={!canEdit}
          value={issue.statusId}
          onChange={(statusId: string) => update({ statusId })}
          options={statuses.map((status) => ({ value: status.id, label: status.name }))}
        />
      </FieldRow>

      <FieldRow label="Priority">
        <Select
          disabled={!canEdit}
          allowClear
          value={issue.priorityId ?? undefined}
          onChange={(priorityId: string | undefined) => update({ priorityId: priorityId ?? null })}
          options={priorities.map((priority) => ({ value: priority.id, label: priority.name }))}
        />
      </FieldRow>

      <FieldRow label="Assignee">
        <Select
          id="issue-assignee-field"
          disabled={!canEdit}
          allowClear
          showSearch
          value={issue.assignee?.id}
          optionFilterProp="label"
          onChange={(assigneeId: string | undefined) => update({ assigneeId: assigneeId ?? null })}
          options={members.map((member) => ({
            value: member.user.id,
            label: `${member.user.firstName} ${member.user.lastName}`,
          }))}
          optionRender={(option) => {
            const member = members.find((m) => m.user.id === option.value);
            return (
              <Flex align="center" gap={8}>
                {member && <UserAvatar user={member.user} size={20} showTooltip={false} />}
                {option.label}
              </Flex>
            );
          }}
        />
      </FieldRow>

      <FieldRow label="Reporter">
        <Flex align="center" gap={8}>
          <UserAvatar user={issue.reporter} size={22} />
          <Typography.Text style={{ fontSize: 13 }}>
            {issue.reporter.firstName} {issue.reporter.lastName}
          </Typography.Text>
        </Flex>
      </FieldRow>

      <FieldRow label="Labels">
        <MultiSelect
          disabled={!canEdit}
          value={issue.labelIds}
          onChange={(labelIds: string[]) => update({ labelIds })}
          options={labels.map((label) => ({ value: label.id, label: label.name }))}
        />
      </FieldRow>

      <FieldRow label="Story Points">
        <InputNumber
          disabled={!canEdit}
          min={0}
          style={{ width: '100%' }}
          value={issue.storyPoints ?? undefined}
          onChange={(value) => update({ storyPoints: value ?? null })}
        />
      </FieldRow>

      <FieldRow label="Start Date">
        <DatePicker
          disabled={!canEdit}
          style={{ width: '100%' }}
          value={issue.startDate ? dayjs(issue.startDate) : null}
          onChange={(date) => update({ startDate: date ? date.toISOString() : null })}
        />
      </FieldRow>

      <FieldRow label="Due Date">
        <DatePicker
          disabled={!canEdit}
          style={{ width: '100%' }}
          value={issue.dueDate ? dayjs(issue.dueDate) : null}
          onChange={(date) => update({ dueDate: date ? date.toISOString() : null })}
        />
      </FieldRow>

      {issue.type === 'bug' && (
        <>
          <FieldRow label="Severity">
            <Select
              disabled={!canEdit}
              allowClear
              value={issue.severity ?? undefined}
              onChange={(severity: string | undefined) =>
                update({ severity: (severity as never) ?? null })
              }
              options={ISSUE_SEVERITIES.map((value) => ({ value, label: value }))}
            />
          </FieldRow>
          <FieldRow label="Reproducibility">
            <Select
              disabled={!canEdit}
              allowClear
              value={issue.reproducibility ?? undefined}
              onChange={(value: string | undefined) =>
                update({ reproducibility: (value as never) ?? null })
              }
              options={ISSUE_REPRODUCIBILITIES.map((value) => ({
                value,
                label: value.replaceAll('_', ' '),
              }))}
            />
          </FieldRow>
        </>
      )}
    </Flex>
  );
}
