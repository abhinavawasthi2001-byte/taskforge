'use client';

import { Col, Flex, Row, Typography } from 'antd';
import { Minus, Plus } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { BoardCardOverlay } from '@/components/board';
import { IssueQuickViewDrawer } from '@/components/issue/IssueQuickViewDrawer';
import { CapacityMeter, SprintGoalsList, SprintHeader } from '@/components/sprint';
import { useProject } from '@/hooks/useProject';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { useSprintGoals } from '@/hooks/useSprintGoals';
import { useSprintPlanning } from '@/hooks/useSprintPlanning';
import { sprintApi } from '@/services/sprint.service';
import type { BoardCard } from '@/types/board.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/**
 * Backlog ↔ Sprint moves here are explicit Add/Remove buttons rather than
 * a cross-page drag surface — `KanbanBoard`'s `@dnd-kit` context is scoped
 * to ONE board's columns, and stretching it across two independent lists
 * on a different page would duplicate that drag machinery for little
 * benefit. This mirrors the Board Backlog page's own click-based move
 * action rather than inventing a second drag-and-drop implementation.
 */
export default function SprintPlanningPage() {
  const { id: workspaceId, projectId, boardId, sprintId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
    sprintId: string;
  }>();
  const { data: project } = useProject(projectId);
  const { data, isLoading, refetch } = useSprintPlanning(sprintId);
  const { data: goals, refetch: refetchGoals } = useSprintGoals(sprintId);
  const { prioritiesById, labelsById } = useProjectTaxonomy(projectId);

  const [search, setSearch] = useState('');
  const [previewIssueId, setPreviewIssueId] = useState<string | null>(null);
  const [busyIssueId, setBusyIssueId] = useState<string | null>(null);

  const canManage = project?.myPermissions.includes('sprint:manage') ?? false;
  const canPlan = project?.myPermissions.includes('sprint:plan') ?? false;

  const handleAdd = async (issueId: string) => {
    setBusyIssueId(issueId);
    try {
      await sprintApi.addIssue(sprintId, issueId);
      refetch();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyIssueId(null);
    }
  };

  const handleRemove = async (issueId: string) => {
    setBusyIssueId(issueId);
    try {
      await sprintApi.removeIssue(sprintId, issueId);
      refetch();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyIssueId(null);
    }
  };

  if (isLoading || !data) {
    return <Loader />;
  }

  const { sprint, backlogIssues, sprintIssues, capacity } = data;
  const filteredBacklog = backlogIssues.filter(
    (card) =>
      !search ||
      card.title.toLowerCase().includes(search.toLowerCase()) ||
      card.key.toLowerCase().includes(search.toLowerCase()),
  );

  function renderCard(card: BoardCard, action: 'add' | 'remove') {
    return (
      <div key={card.id} style={{ position: 'relative' }} onClick={() => setPreviewIssueId(card.id)}>
        <BoardCardOverlay
          card={card}
          prioritiesById={prioritiesById}
          labelsById={labelsById}
          density="compact"
          interactive
        />
        {canPlan && (
          <Button
            type="text"
            size="small"
            icon={action === 'add' ? <Plus size={14} /> : <Minus size={14} />}
            loading={busyIssueId === card.id}
            onClick={(event) => {
              event.stopPropagation();
              action === 'add' ? handleAdd(card.id) : handleRemove(card.id);
            }}
            style={{ position: 'absolute', top: 6, right: 6 }}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      <SprintHeader
        sprint={sprint}
        workspaceId={workspaceId}
        projectId={projectId}
        boardId={boardId}
        active="planning"
        canManage={canManage}
      />

      <Row gutter={[16, 16]} style={{ marginTop: 12 }}>
        <Col xs={24} md={8}>
          <Flex vertical gap={16}>
            <DashboardCard title="Capacity">
              <CapacityMeter
                storyPointCapacity={capacity.storyPointCapacity}
                committedPoints={capacity.committedPoints}
                isOverloaded={capacity.isOverloaded}
              />
            </DashboardCard>
            <DashboardCard title="Sprint Goals">
              <SprintGoalsList
                goals={goals ?? []}
                canManage={canManage}
                onCreate={(text) =>
                  sprintApi.createGoal(sprintId, text).then(() => {
                    refetchGoals();
                  })
                }
                onToggle={(goalId, isCompleted) =>
                  sprintApi.updateGoal(goalId, { isCompleted }).then(() => {
                    refetchGoals();
                  })
                }
                onDelete={(goalId) =>
                  sprintApi.deleteGoal(goalId).then(() => {
                    refetchGoals();
                  })
                }
              />
            </DashboardCard>
          </Flex>
        </Col>

        <Col xs={24} md={8}>
          <DashboardCard title="Backlog">
            <Flex vertical gap={10}>
              <Input
                placeholder="Search backlog"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {filteredBacklog.length === 0 ? (
                <EmptyState description="No backlog issues" />
              ) : (
                <div style={{ maxHeight: 560, overflowY: 'auto' }}>
                  {filteredBacklog.map((card) => renderCard(card, 'add'))}
                </div>
              )}
            </Flex>
          </DashboardCard>
        </Col>

        <Col xs={24} md={8}>
          <DashboardCard
            title="This Sprint"
            extra={
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {sprintIssues.length} issue{sprintIssues.length === 1 ? '' : 's'}
              </Typography.Text>
            }
          >
            {sprintIssues.length === 0 ? (
              <EmptyState description="Add issues from the backlog" />
            ) : (
              <div style={{ maxHeight: 560, overflowY: 'auto' }}>
                {sprintIssues.map((card) => renderCard(card, 'remove'))}
              </div>
            )}
          </DashboardCard>
        </Col>
      </Row>

      <IssueQuickViewDrawer
        issueId={previewIssueId}
        workspaceId={workspaceId}
        projectId={projectId}
        onClose={() => setPreviewIssueId(null)}
        onChanged={refetch}
      />
    </div>
  );
}
