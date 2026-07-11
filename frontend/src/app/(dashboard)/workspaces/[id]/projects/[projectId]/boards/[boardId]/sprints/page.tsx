'use client';

import { Col, Row } from 'antd';
import { Plus } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

import { CardGridSkeleton } from '@/components/ui/CardGridSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { SprintFormModal, SprintSummaryCard } from '@/components/sprint';
import { ROUTES } from '@/constants/routes.constants';
import { useBoard } from '@/hooks/useBoard';
import { useProject } from '@/hooks/useProject';
import { useSprints } from '@/hooks/useSprints';
import { sprintApi } from '@/services/sprint.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/** Sprint List — one board's collection of sprints, plus an "Archived" tab. Sprints are board-scoped (Board → Backlog → Sprint) — see docs/phase-7-sprints.md. */
export default function BoardSprintsPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
  }>();
  const router = useRouter();
  const { data: project } = useProject(projectId);
  const { data: board } = useBoard(boardId);
  const canCreate = project?.myPermissions.includes('sprint:manage') ?? false;

  const [archivedOnly, setArchivedOnly] = useState(false);
  const { data: sprints, isLoading } = useSprints({ boardId, includeArchived: archivedOnly });
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleCreate = async (values: {
    name: string;
    goal: string;
    description: string;
    startDate: string;
    endDate: string;
    storyPointCapacity: number | null;
  }) => {
    setCreating(true);
    try {
      const sprint = await sprintApi.create({
        boardId,
        ...values,
        startDate: values.startDate || undefined,
        endDate: values.endDate || undefined,
      });
      messageHelper.success('Sprint created');
      setCreateOpen(false);
      router.push(ROUTES.projectBoardSprintPlanning(workspaceId, projectId, boardId, sprint.id));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const visibleSprints = (sprints ?? []).filter((sprint) => sprint.isArchived === archivedOnly);

  return (
    <div>
      <PageHeader
        title={board ? `${board.board.name} · Sprints` : 'Sprints'}
        extra={
          canCreate ? (
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
              Create Sprint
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
        ) : visibleSprints.length === 0 ? (
          <EmptyState description={archivedOnly ? 'No archived sprints' : 'No sprints yet'} />
        ) : (
          <Row gutter={[16, 16]}>
            {visibleSprints.map((sprint) => (
              <Col key={sprint.id} xs={24} sm={12} md={8} lg={6}>
                <SprintSummaryCard
                  sprint={sprint}
                  onClick={() =>
                    router.push(
                      sprint.status === 'planning'
                        ? ROUTES.projectBoardSprintPlanning(workspaceId, projectId, boardId, sprint.id)
                        : ROUTES.projectBoardSprint(workspaceId, projectId, boardId, sprint.id),
                    )
                  }
                />
              </Col>
            ))}
          </Row>
        )}
      </div>

      <SprintFormModal
        open={createOpen}
        loading={creating}
        onSubmit={handleCreate}
        onCancel={() => setCreateOpen(false)}
      />
    </div>
  );
}
