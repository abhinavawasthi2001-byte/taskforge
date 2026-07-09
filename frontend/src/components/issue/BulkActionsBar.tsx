'use client';

import { Flex, Typography } from 'antd';
import { Archive, Copy, Trash2, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { messageHelper } from '@/components/ui/messageHelper';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { Select } from '@/components/ui/Select';
import { issueApi } from '@/services/issue.service';
import type { ProjectPriority, ProjectStatusItem } from '@/types/project.types';

interface BulkActionsBarProps {
  selectedIds: string[];
  statuses: ProjectStatusItem[];
  priorities: ProjectPriority[];
  onDone: () => void;
}

/** Shown above the issue list once at least one row is selected — backs the spec's "BULK ACTIONS" section (an addition beyond the literal endpoint list, see docs/phase-5-issues.md). */
export function BulkActionsBar({ selectedIds, statuses, priorities, onDone }: BulkActionsBarProps) {
  if (selectedIds.length === 0) {
    return null;
  }

  const run = async (
    action: () => Promise<{ succeeded: string[]; failed: unknown[] }>,
    verb: string,
  ) => {
    const result = await action();
    if (result.failed.length > 0) {
      messageHelper.warning(
        `${verb}: ${result.succeeded.length} succeeded, ${result.failed.length} failed`,
      );
    } else {
      messageHelper.success(`${verb} ${result.succeeded.length} issue(s)`);
    }
    onDone();
  };

  return (
    <Flex
      align="center"
      gap={12}
      style={{
        padding: '8px 14px',
        marginBottom: 12,
        borderRadius: 8,
        background: 'var(--tf-color-primary-soft)',
      }}
    >
      <Typography.Text strong style={{ fontSize: 13 }}>
        {selectedIds.length} selected
      </Typography.Text>

      <Select
        placeholder="Set status"
        size="small"
        style={{ width: 140 }}
        options={statuses.map((status) => ({ value: status.id, label: status.name }))}
        onChange={(statusId: string) =>
          run(() => issueApi.bulkStatus(selectedIds, statusId), 'Updated status for')
        }
      />
      <Select
        placeholder="Set priority"
        size="small"
        style={{ width: 140 }}
        options={priorities.map((priority) => ({ value: priority.id, label: priority.name }))}
        onChange={(priorityId: string) =>
          run(() => issueApi.bulkPriority(selectedIds, priorityId), 'Updated priority for')
        }
      />
      <Button
        size="small"
        icon={<Copy size={13} />}
        onClick={() => run(() => issueApi.bulkDuplicate(selectedIds), 'Duplicated')}
      >
        Duplicate
      </Button>
      <Button
        size="small"
        icon={<Archive size={13} />}
        onClick={() => run(() => issueApi.bulkArchive(selectedIds), 'Archived')}
      >
        Archive
      </Button>
      <Popconfirm
        title={`Delete ${selectedIds.length} issue(s)?`}
        description="This cannot be undone."
        onConfirm={() => run(() => issueApi.bulkDelete(selectedIds), 'Deleted')}
      >
        <Button size="small" danger icon={<Trash2 size={13} />}>
          Delete
        </Button>
      </Popconfirm>
      <div style={{ flex: 1 }} />
      <Button size="small" type="text" icon={<X size={13} />} onClick={onDone}>
        Clear selection
      </Button>
    </Flex>
  );
}
