'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { message, Button } from 'antd';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { boardApi } from '@/services/board.service';
import BacklogList from '@/components/board/BacklogList';

export default function DedicatedBacklogPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{ id: string; projectId: string; boardId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Fetch Board details
  const { data: board, isLoading: isBoardLoading } = useQuery({
    queryKey: ['board', boardId],
    queryFn: () => boardApi.get(boardId),
    enabled: !!boardId,
  });

  // Fetch Board columns for backlog target move selection
  const { data: columns, isLoading: isColumnsLoading } = useQuery({
    queryKey: ['board-columns', boardId],
    queryFn: () => boardApi.listColumns(boardId),
    enabled: !!boardId,
  });

  // Fetch Backlog Issues
  const { data: backlogData, isLoading: isBacklogLoading, refetch } = useQuery({
    queryKey: ['board-backlog-dedicated', boardId],
    queryFn: () => boardApi.getBacklog(boardId),
    enabled: !!boardId,
  });

  // Move Backlog to board mutation
  const moveBacklogMutation = useMutation({
    mutationFn: (payload: { issueId: string; targetColumnId: string }) =>
      boardApi.moveBacklogIssueToBoard(boardId, payload),
    onSuccess: () => {
      message.success('Issue successfully added to active board');
      queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
      refetch();
    },
    onError: () => message.error('Failed to move issue to board'),
  });

  const handleMove = (issueId: string) => {
    if (!columns || columns.length === 0) {
      message.error('Please configure at least one column on the board first.');
      return;
    }
    // Default: move to the first column (highest priority backlog status column)
    moveBacklogMutation.mutate({ issueId, targetColumnId: columns[0].id });
  };

  const handleIssueClick = (issue: any) => {
    router.push(`/workspaces/${workspaceId}/projects/${projectId}/issues#issue-${issue._id}`);
  };

  if (isBoardLoading || isColumnsLoading) return <Loader />;
  if (!board) return <div>Board not found</div>;

  return (
    <div>
      <PageHeader
        title={`${board.name} Backlog`}
        subtitle="Plan work by staging ungrouped backlog issues onto active board columns."
        breadcrumb={{
          items: [
            { title: 'Boards', href: `/workspaces/${workspaceId}/projects/${projectId}/boards` },
            { title: board.name, href: `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}` },
            { title: 'Backlog' },
          ]
        }}
        extra={
          <Button
            icon={<ArrowLeft size={14} />}
            onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}`)}
          >
            Back to Board
          </Button>
        }
      />

      <div style={{ padding: 24 }}>
        <BacklogList
          issues={backlogData?.issues ?? []}
          loading={isBacklogLoading}
          onIssueClick={handleIssueClick}
          onMoveToBoard={handleMove}
        />
      </div>
    </div>
  );
}
