'use client';

import { Flex, Typography } from 'antd';
import { useParams } from 'next/navigation';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { BoardHeader } from '@/components/board';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { useBoard } from '@/hooks/useBoard';
import { useBoardActivity } from '@/hooks/useBoardActivity';
import { useBoardRealtime } from '@/hooks/useBoardRealtime';
import { useProject } from '@/hooks/useProject';
import { boardApi } from '@/services/board.service';
import type { BoardActivity } from '@/types/board.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

function describeAction(activity: BoardActivity): string {
  const key = activity.metadata.issueKeys as string[] | undefined;
  switch (activity.action) {
    case 'board.created':
      return 'created this board';
    case 'board.updated':
      return 'updated the board';
    case 'board.archived':
      return 'archived the board';
    case 'board.restored':
      return 'restored the board';
    case 'board.duplicated':
      return 'duplicated this board';
    case 'column.created':
      return `created the "${activity.metadata.name ?? ''}" column`;
    case 'column.updated':
      return `updated the "${activity.metadata.columnName ?? ''}" column`;
    case 'column.deleted':
      return `deleted the "${activity.metadata.name ?? ''}" column`;
    case 'columns.reordered':
      return 'reordered the columns';
    case 'issue.moved':
      return `moved ${key?.join(', ') ?? 'an issue'} to ${activity.metadata.toColumnName ?? 'a column'}`;
    case 'wip_limit.changed':
      return `set the WIP limit on "${activity.metadata.columnName ?? ''}" to ${activity.metadata.wipLimit ?? 'none'}`;
    default:
      return activity.action;
  }
}

export default function BoardActivityPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
  }>();
  const { data: project } = useProject(projectId);
  const { data: board, refetch: refetchBoard } = useBoard(boardId);
  const { data: activity, isLoading } = useBoardActivity(boardId);
  useBoardRealtime(projectId, boardId);

  const canManage = project?.myPermissions.includes('board:manage') ?? false;

  if (!board) return null;

  return (
    <div>
      <BoardHeader
        board={board.board}
        workspaceId={workspaceId}
        projectId={projectId}
        active="activity"
        canManage={canManage}
        onToggleFavorite={() => boardApi.toggleFavorite(boardId).then(() => refetchBoard())}
        onTogglePin={() => boardApi.togglePin(boardId).then(() => refetchBoard())}
      />

      <DashboardCard title="Activity">
        {isLoading ? (
          <ListRowsSkeleton rows={6} avatarSize={28} lines={1} />
        ) : !activity || activity.items.length === 0 ? (
          <EmptyState description="No activity yet" />
        ) : (
          <Flex vertical gap={16}>
            {activity.items.map((item) => (
              <Flex key={item.id} align="center" gap={10}>
                <UserAvatar user={item.actor} size={28} showTooltip={false} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Typography.Text style={{ fontSize: 13 }}>
                    {item.actor ? `${item.actor.firstName} ${item.actor.lastName}` : 'Someone'}{' '}
                    <Typography.Text type="secondary">{describeAction(item)}</Typography.Text>
                  </Typography.Text>
                </div>
                <Typography.Text type="secondary" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                  {formatRelativeTime(item.createdAt)}
                </Typography.Text>
              </Flex>
            ))}
          </Flex>
        )}
      </DashboardCard>
    </div>
  );
}
