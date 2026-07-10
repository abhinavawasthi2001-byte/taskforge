'use client';

import { Col, Row } from 'antd';
import { Plus } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { CardGridSkeleton } from '@/components/ui/CardGridSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { BoardFormModal, BoardSummaryCard } from '@/components/board';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes.constants';
import { useProject } from '@/hooks/useProject';
import { boardApi } from '@/services/board.service';
import type { BoardListItem } from '@/types/board.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/** Boards List — one project's collection of Kanban/Scrum/Personal/Team boards, plus an "Archived" tab. */
export default function ProjectBoardsPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const router = useRouter();
  const { data: project } = useProject(projectId);
  const canCreate = project?.myPermissions.includes('board:manage') ?? false;

  const [archivedOnly, setArchivedOnly] = useState(false);
  const [items, setItems] = useState<BoardListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const load = () => {
    setIsLoading(true);
    boardApi
      .list({ projectId, archivedOnly, limit: 50 })
      .then((page) => setItems(page.items))
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => setIsLoading(false));
  };

  useEffect(load, [projectId, archivedOnly]);

  const handleCreate = async (values: {
    name: string;
    description: string;
    color: string;
    type: 'kanban' | 'scrum' | 'personal' | 'team';
    visibility: 'project' | 'private';
  }) => {
    setCreating(true);
    try {
      const board = await boardApi.create({ projectId, ...values });
      messageHelper.success('Board created');
      setCreateOpen(false);
      router.push(ROUTES.projectBoard(workspaceId, projectId, board.id));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const toggleFavorite = async (boardId: string) => {
    await boardApi.toggleFavorite(boardId);
    load();
  };

  const togglePin = async (boardId: string) => {
    await boardApi.togglePin(boardId);
    load();
  };

  return (
    <div>
      <PageHeader
        title={project ? `${project.name} · Boards` : 'Boards'}
        extra={
          canCreate ? (
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
              Create Board
            </Button>
          ) : null
        }
      />

      <Tabs
        items={[
          { key: 'active', label: 'Active' },
          { key: 'archived', label: 'Archived' },
        ]}
        activeKey={archivedOnly ? 'archived' : 'active'}
        onChange={(key) => setArchivedOnly(key === 'archived')}
      />

      <div style={{ marginTop: 16 }}>
        {isLoading ? (
          <CardGridSkeleton />
        ) : items.length === 0 ? (
          <EmptyState description={archivedOnly ? 'No archived boards' : 'No boards yet'} />
        ) : (
          <Row gutter={[16, 16]}>
            {items.map((board) => (
              <Col key={board.id} xs={24} sm={12} md={8} lg={6}>
                <BoardSummaryCard
                  board={board}
                  onClick={() => router.push(ROUTES.projectBoard(workspaceId, projectId, board.id))}
                  onToggleFavorite={() => toggleFavorite(board.id)}
                  onTogglePin={() => togglePin(board.id)}
                />
              </Col>
            ))}
          </Row>
        )}
      </div>

      <BoardFormModal open={createOpen} loading={creating} onSubmit={handleCreate} onCancel={() => setCreateOpen(false)} />
    </div>
  );
}
