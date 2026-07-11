'use client';

import { Flex, Typography } from 'antd';
import { Copy, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import { SprintStatusBadge } from '@/components/sprint/SprintStatusBadge';
import { ROUTES } from '@/constants/routes.constants';
import type { Sprint } from '@/types/sprint.types';

interface SprintHeaderProps {
  sprint: Sprint;
  workspaceId: string;
  projectId: string;
  boardId: string;
  active: 'board' | 'planning' | 'dashboard' | 'retrospective' | 'standup';
  canManage: boolean;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onStart?: () => void;
  onComplete?: () => void;
  onReopen?: () => void;
  onCancel?: () => void;
}

const NAV_ITEMS: Array<{ key: SprintHeaderProps['active']; label: string }> = [
  { key: 'board', label: 'Sprint Board' },
  { key: 'planning', label: 'Planning' },
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'retrospective', label: 'Retrospective' },
  { key: 'standup', label: 'Standup' },
];

function navHref(
  item: SprintHeaderProps['active'],
  workspaceId: string,
  projectId: string,
  boardId: string,
  sprintId: string,
): string {
  switch (item) {
    case 'board':
      return ROUTES.projectBoardSprint(workspaceId, projectId, boardId, sprintId);
    case 'planning':
      return ROUTES.projectBoardSprintPlanning(workspaceId, projectId, boardId, sprintId);
    case 'dashboard':
      return ROUTES.projectBoardSprintDashboard(workspaceId, projectId, boardId, sprintId);
    case 'retrospective':
      return ROUTES.projectBoardSprintRetrospective(workspaceId, projectId, boardId, sprintId);
    case 'standup':
      return ROUTES.projectBoardSprintStandup(workspaceId, projectId, boardId, sprintId);
  }
}

/** Lifecycle actions shown depend on `sprint.status` — mirrors a Jira-style sprint action menu. */
export function SprintHeader({
  sprint,
  workspaceId,
  projectId,
  boardId,
  active,
  canManage,
  onEdit,
  onDuplicate,
  onDelete,
  onStart,
  onComplete,
  onReopen,
  onCancel,
}: SprintHeaderProps) {
  return (
    <Flex vertical gap={10} style={{ marginBottom: 12 }}>
      <Flex align="center" justify="space-between" gap={10}>
        <Flex align="center" gap={10} style={{ minWidth: 0 }}>
          <Typography.Title level={4} style={{ margin: 0 }} ellipsis>
            {sprint.name}
          </Typography.Title>
          <SprintStatusBadge status={sprint.status} />
        </Flex>
        <Flex align="center" gap={8}>
          {canManage && sprint.status === 'planning' && onStart && (
            <Button type="primary" size="small" onClick={onStart}>
              Start sprint
            </Button>
          )}
          {canManage && sprint.status === 'active' && onComplete && (
            <Button type="primary" size="small" onClick={onComplete}>
              Complete sprint
            </Button>
          )}
          {canManage && sprint.status === 'completed' && onReopen && (
            <Button size="small" onClick={onReopen}>
              Reopen
            </Button>
          )}
          {canManage && (onEdit || onDuplicate || onDelete || onCancel) && (
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  onEdit ? { key: 'edit', label: 'Edit', icon: <Pencil size={14} /> } : null,
                  onDuplicate ? { key: 'duplicate', label: 'Duplicate', icon: <Copy size={14} /> } : null,
                  onCancel && sprint.status !== 'cancelled' && sprint.status !== 'completed'
                    ? { key: 'cancel', label: 'Cancel sprint' }
                    : null,
                  onDelete
                    ? { key: 'delete', label: 'Delete', danger: true, icon: <Trash2 size={14} /> }
                    : null,
                ].filter((item) => item !== null),
                onClick: ({ key }) => {
                  if (key === 'edit') onEdit?.();
                  if (key === 'duplicate') onDuplicate?.();
                  if (key === 'cancel') onCancel?.();
                  if (key === 'delete') onDelete?.();
                },
              }}
            >
              <IconButton icon={<MoreHorizontal size={16} />} />
            </Dropdown>
          )}
        </Flex>
      </Flex>

      <Flex gap={4}>
        {NAV_ITEMS.map((item) => (
          <Link key={item.key} href={navHref(item.key, workspaceId, projectId, boardId, sprint.id)}>
            <Button type={active === item.key ? 'primary' : 'text'} size="small">
              {item.label}
            </Button>
          </Link>
        ))}
      </Flex>
    </Flex>
  );
}
