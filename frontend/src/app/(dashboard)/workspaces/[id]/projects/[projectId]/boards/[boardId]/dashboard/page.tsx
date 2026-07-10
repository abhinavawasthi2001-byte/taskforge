'use client';

import { useParams } from 'next/navigation';

import { Loader } from '@/components/ui/Loader';
import { BoardHeader, BoardStatisticsPanel } from '@/components/board';
import { useBoard } from '@/hooks/useBoard';
import { useBoardDashboard } from '@/hooks/useBoardDashboard';
import { useBoardRealtime } from '@/hooks/useBoardRealtime';
import { useProject } from '@/hooks/useProject';
import { boardApi } from '@/services/board.service';

export default function BoardDashboardPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
  }>();
  const { data: project } = useProject(projectId);
  const { data: board, refetch: refetchBoard } = useBoard(boardId);
  const { data: stats, isLoading } = useBoardDashboard(boardId);
  useBoardRealtime(projectId, boardId);

  const canManage = project?.myPermissions.includes('board:manage') ?? false;

  if (!board) return null;

  return (
    <div>
      <BoardHeader
        board={board.board}
        workspaceId={workspaceId}
        projectId={projectId}
        active="dashboard"
        canManage={canManage}
        onToggleFavorite={() => boardApi.toggleFavorite(boardId).then(() => refetchBoard())}
        onTogglePin={() => boardApi.togglePin(boardId).then(() => refetchBoard())}
      />

      {isLoading || !stats ? <Loader /> : <BoardStatisticsPanel stats={stats} />}
    </div>
  );
}
