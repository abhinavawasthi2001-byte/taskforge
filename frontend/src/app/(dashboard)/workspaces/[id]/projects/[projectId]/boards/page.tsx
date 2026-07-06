'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Radio, Space, Flex, Spin, message } from 'antd';
import { Plus, RefreshCw, LayoutGrid } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { boardApi } from '@/services/board.service';
import BoardCard from '@/components/board/BoardCard';
import BoardCreateModal from '@/components/board/BoardCreateModal';

type FilterType = 'all' | 'favorites' | 'pinned' | 'archived';

export default function ProjectBoardsPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<FilterType>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Fetch boards
  const { data: boardsPage, isLoading, refetch } = useQuery({
    queryKey: ['boards', projectId, filter],
    queryFn: () =>
      boardApi.list({
        projectId,
        isArchived: filter === 'archived',
        limit: 100,
      }),
    enabled: !!projectId,
  });

  const boards = boardsPage?.items ?? [];

  // Filter client-side for pinned and favorites
  const filteredBoards = boards.filter((b) => {
    if (filter === 'favorites') return (b as any).isFavorite;
    if (filter === 'pinned') return (b as any).isPinned;
    return true;
  });

  // Create Board mutation
  const createMutation = useMutation({
    mutationFn: boardApi.create,
    onSuccess: (newBoard) => {
      message.success('Board created successfully');
      setIsCreateOpen(false);
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
      router.push(`/workspaces/${workspaceId}/projects/${projectId}/boards/${newBoard.id}`);
    },
    onError: () => {
      message.error('Failed to create board');
    },
  });

  // Favorite Board mutation
  const favoriteMutation = useMutation({
    mutationFn: boardApi.favorite,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
    },
  });

  // Archive Board mutation
  const archiveMutation = useMutation({
    mutationFn: boardApi.archive,
    onSuccess: () => {
      message.success('Board archived');
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
    },
  });

  // Duplicate Board mutation
  const duplicateMutation = useMutation({
    mutationFn: (payload: { boardId: string; name: string }) =>
      boardApi.duplicate(payload.boardId, payload.name),
    onSuccess: () => {
      message.success('Board duplicated');
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
    },
  });

  // Delete Board mutation
  const deleteMutation = useMutation({
    mutationFn: boardApi.delete,
    onSuccess: () => {
      message.success('Board deleted');
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
    },
  });

  const handleCreate = (values: any) => {
    createMutation.mutate({
      projectId,
      workspaceId,
      ...values,
    });
  };

  const handleFavorite = (boardId: string) => {
    favoriteMutation.mutate(boardId);
  };

  const handleArchive = (boardId: string) => {
    archiveMutation.mutate(boardId);
  };

  const handleDuplicate = (boardId: string) => {
    const newName = prompt('Enter duplicate board name:');
    if (newName?.trim()) {
      duplicateMutation.mutate({ boardId, name: newName });
    }
  };

  const handleDelete = (boardId: string) => {
    if (confirm('Are you sure you want to permanently delete this board? This will remove all column configurations.')) {
      deleteMutation.mutate(boardId);
    }
  };

  return (
    <div style={{ padding: '0 0 24px 0' }}>
      <PageHeader
        title="Project Boards"
        subtitle="Visualize and manage your project workflows with customizable boards."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: `/workspaces` },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Project', href: `/workspaces/${workspaceId}/projects/${projectId}` },
            { title: 'Boards' },
          ]
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Refresh
            </Button>
            <Button
              type="primary"
              icon={<Plus size={14} />}
              onClick={() => setIsCreateOpen(true)}
            >
              New Board
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px', marginBottom: 16 }}>
        <Radio.Group value={filter} onChange={(e) => setFilter(e.target.value)} size="small">
          <Radio.Button value="all">All Boards</Radio.Button>
          <Radio.Button value="favorites">Favorites</Radio.Button>
          <Radio.Button value="pinned">Pinned</Radio.Button>
          <Radio.Button value="archived">Archived</Radio.Button>
        </Radio.Group>
      </div>

      {isLoading ? (
        <Loader />
      ) : filteredBoards.length === 0 ? (
        <Flex
          vertical
          align="center"
          justify="center"
          style={{ minHeight: 300, color: 'var(--tf-color-text-secondary)' }}
        >
          <LayoutGrid size={48} style={{ color: 'var(--tf-color-text-tertiary)', marginBottom: 16 }} />
          <h3>No boards found</h3>
          <p>Create a board to start visual issue tracking.</p>
          <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsCreateOpen(true)}>
            Create Board
          </Button>
        </Flex>
      ) : (
        <div className="boards-grid">
          {filteredBoards.map((board) => (
            <BoardCard
              key={board.id}
              board={board}
              workspaceId={workspaceId}
              projectId={projectId}
              onFavorite={handleFavorite}
              onArchive={handleArchive}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <BoardCreateModal
        open={isCreateOpen}
        projectId={projectId}
        workspaceId={workspaceId}
        onSave={handleCreate}
        onClose={() => setIsCreateOpen(false)}
        loading={createMutation.isPending}
      />
    </div>
  );
}
