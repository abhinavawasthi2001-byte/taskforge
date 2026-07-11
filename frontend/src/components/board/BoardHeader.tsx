'use client';

import { Flex, Typography } from 'antd';
import { Copy, MoreHorizontal, Pin, Star, Trash2 } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import { Tooltip } from '@/components/ui/Tooltip';
import { ROUTES } from '@/constants/routes.constants';
import type { Board } from '@/types/board.types';

interface BoardHeaderProps {
  board: Board;
  workspaceId: string;
  projectId: string;
  active: 'board' | 'backlog' | 'sprints' | 'dashboard' | 'settings' | 'activity';
  canManage: boolean;
  onToggleFavorite: () => void;
  onTogglePin: () => void;
  /** Board-structure actions — omitted on secondary pages (Backlog/Dashboard/Activity) where only the Kanban and Settings pages own these mutations. */
  onDuplicate?: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
}

const NAV_ITEMS: Array<{ key: BoardHeaderProps['active']; label: string }> = [
  { key: 'board', label: 'Board' },
  { key: 'backlog', label: 'Backlog' },
  { key: 'sprints', label: 'Sprints' },
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'activity', label: 'Activity' },
  { key: 'settings', label: 'Settings' },
];

function navHref(item: BoardHeaderProps['active'], workspaceId: string, projectId: string, boardId: string): string {
  switch (item) {
    case 'board':
      return ROUTES.projectBoard(workspaceId, projectId, boardId);
    case 'backlog':
      return ROUTES.projectBoardBacklog(workspaceId, projectId, boardId);
    case 'sprints':
      return ROUTES.projectBoardSprints(workspaceId, projectId, boardId);
    case 'dashboard':
      return ROUTES.projectBoardDashboard(workspaceId, projectId, boardId);
    case 'settings':
      return ROUTES.projectBoardSettings(workspaceId, projectId, boardId);
    case 'activity':
      return ROUTES.projectBoardActivity(workspaceId, projectId, boardId);
  }
}

export function BoardHeader({
  board,
  workspaceId,
  projectId,
  active,
  canManage,
  onToggleFavorite,
  onTogglePin,
  onDuplicate,
  onArchive,
  onDelete,
}: BoardHeaderProps) {
  return (
    <Flex vertical gap={10} style={{ marginBottom: 12 }}>
      <Flex align="center" justify="space-between" gap={10}>
        <Flex align="center" gap={10} style={{ minWidth: 0 }}>
          <span
            style={{ width: 12, height: 12, borderRadius: 4, background: board.color, flexShrink: 0 }}
          />
          <Typography.Title level={4} style={{ margin: 0 }} ellipsis>
            {board.name}
          </Typography.Title>
          {board.isArchived && <Typography.Text type="secondary">(Archived)</Typography.Text>}
        </Flex>
        <Flex align="center" gap={4}>
          <Tooltip title={board.isFavorite ? 'Unfavorite' : 'Favorite'}>
            <IconButton
              icon={
                <Star
                  size={16}
                  fill={board.isFavorite ? 'var(--tf-color-warning)' : 'none'}
                  color={board.isFavorite ? 'var(--tf-color-warning)' : undefined}
                />
              }
              onClick={onToggleFavorite}
            />
          </Tooltip>
          <Tooltip title={board.isPinned ? 'Unpin' : 'Pin'}>
            <IconButton
              icon={
                <Pin
                  size={16}
                  fill={board.isPinned ? 'var(--tf-color-primary)' : 'none'}
                  color={board.isPinned ? 'var(--tf-color-primary)' : undefined}
                />
              }
              onClick={onTogglePin}
            />
          </Tooltip>
          {canManage && (onDuplicate || onArchive || onDelete) && (
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  onDuplicate ? { key: 'duplicate', label: 'Duplicate', icon: <Copy size={14} /> } : null,
                  onDuplicate && onArchive ? { type: 'divider' as const } : null,
                  onArchive ? { key: 'archive', label: board.isArchived ? 'Restore' : 'Archive' } : null,
                  onDelete
                    ? { key: 'delete', label: 'Delete', danger: true, icon: <Trash2 size={14} /> }
                    : null,
                ].filter((item) => item !== null),
                onClick: ({ key }) => {
                  if (key === 'duplicate') onDuplicate?.();
                  if (key === 'archive') onArchive?.();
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
          <Link key={item.key} href={navHref(item.key, workspaceId, projectId, board.id)}>
            <Button type={active === item.key ? 'primary' : 'text'} size="small">
              {item.label}
            </Button>
          </Link>
        ))}
      </Flex>
    </Flex>
  );
}
