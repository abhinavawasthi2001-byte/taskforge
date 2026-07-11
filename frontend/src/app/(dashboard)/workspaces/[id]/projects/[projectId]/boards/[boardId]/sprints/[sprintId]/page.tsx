'use client';

import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { Loader } from '@/components/ui/Loader';
import { confirmModal } from '@/components/ui/Modal';
import { messageHelper } from '@/components/ui/messageHelper';
import { KanbanBoard } from '@/components/board';
import { IssueQuickViewDrawer } from '@/components/issue/IssueQuickViewDrawer';
import { SprintFormModal, SprintHeader } from '@/components/sprint';
import { ROUTES } from '@/constants/routes.constants';
import { useBoard } from '@/hooks/useBoard';
import { useProject } from '@/hooks/useProject';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { useRecordRecentItem } from '@/hooks/useRecordRecentItem';
import { useSprint } from '@/hooks/useSprint';
import { useSprintRealtime } from '@/hooks/useSprintRealtime';
import { sprintApi } from '@/services/sprint.service';
import type { BoardColumnWithCards } from '@/types/board.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/**
 * The Active Sprint Board reuses `KanbanBoard` as-is — it's the SAME
 * board's columns/drag-and-drop, just pre-filtered to this sprint's
 * issues before rendering. Drag mutations still call the real board API
 * (unaffected by the client-side filter), so cards not in this sprint
 * simply aren't shown here rather than living in a separate data model.
 */
export default function ActiveSprintBoardPage() {
  const { id: workspaceId, projectId, boardId, sprintId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
    sprintId: string;
  }>();
  const router = useRouter();
  const { data: project } = useProject(projectId);
  const { data: sprint, refetch: refetchSprint } = useSprint(sprintId);
  const { data: boardData, isLoading, refetch: refetchBoard } = useBoard(boardId);
  const { prioritiesById, labelsById } = useProjectTaxonomy(projectId);
  useSprintRealtime(projectId, sprintId);
  useRecordRecentItem(workspaceId, 'sprint', sprintId);

  const [previewIssueId, setPreviewIssueId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const canManage = project?.myPermissions.includes('sprint:manage') ?? false;
  const canMoveIssues = project?.myPermissions.includes('board:move_issue') ?? false;

  const sprintColumns = useMemo<BoardColumnWithCards[]>(() => {
    if (!boardData) return [];
    return boardData.columns.map((column) => ({
      ...column,
      cards: column.cards.filter((card) => card.sprintId === sprintId),
    }));
  }, [boardData, sprintId]);

  const refetch = () => {
    refetchBoard();
    refetchSprint();
  };

  if (isLoading || !boardData || !sprint) {
    return <Loader />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 140px)' }}>
      <SprintHeader
        sprint={sprint}
        workspaceId={workspaceId}
        projectId={projectId}
        boardId={boardId}
        active="board"
        canManage={canManage}
        onEdit={() => setEditOpen(true)}
        onDuplicate={() =>
          sprintApi
            .duplicate(sprintId)
            .then((copy) => {
              messageHelper.success('Sprint duplicated');
              router.push(ROUTES.projectBoardSprintPlanning(workspaceId, projectId, boardId, copy.id));
            })
            .catch((error) => messageHelper.error(getErrorMessage(error)))
        }
        onDelete={() =>
          confirmModal({
            title: 'Delete this sprint?',
            content: 'Its issues return to the backlog — nothing is deleted.',
            okText: 'Delete',
            okButtonProps: { danger: true },
            onOk: () =>
              sprintApi
                .remove(sprintId)
                .then(() => {
                  messageHelper.success('Sprint deleted');
                  router.push(ROUTES.projectBoardSprints(workspaceId, projectId, boardId));
                })
                .catch((error) => messageHelper.error(getErrorMessage(error))),
          })
        }
        onStart={() =>
          sprintApi
            .start(sprintId)
            .then(() => {
              messageHelper.success('Sprint started');
              refetch();
            })
            .catch((error) => messageHelper.error(getErrorMessage(error)))
        }
        onComplete={() =>
          confirmModal({
            title: 'Complete this sprint?',
            content: 'Incomplete issues return to the backlog. This records the sprint’s velocity.',
            okText: 'Complete',
            onOk: () =>
              sprintApi
                .complete(sprintId)
                .then(() => {
                  messageHelper.success('Sprint completed');
                  refetch();
                })
                .catch((error) => messageHelper.error(getErrorMessage(error))),
          })
        }
        onReopen={() =>
          sprintApi
            .reopen(sprintId)
            .then(() => {
              messageHelper.success('Sprint reopened');
              refetch();
            })
            .catch((error) => messageHelper.error(getErrorMessage(error)))
        }
        onCancel={() =>
          confirmModal({
            title: 'Cancel this sprint?',
            content: 'The sprint is marked cancelled — its issues are left as-is.',
            okText: 'Cancel sprint',
            okButtonProps: { danger: true },
            onOk: () =>
              sprintApi
                .cancel(sprintId)
                .then(() => {
                  messageHelper.success('Sprint cancelled');
                  refetch();
                })
                .catch((error) => messageHelper.error(getErrorMessage(error))),
          })
        }
      />

      <div style={{ flex: 1, minHeight: 0 }}>
        <KanbanBoard
          boardId={boardId}
          columns={sprintColumns}
          density="detailed"
          canManageBoard={false}
          canMoveIssues={canMoveIssues && sprint.status === 'active'}
          prioritiesById={prioritiesById}
          labelsById={labelsById}
          selectedIds={new Set()}
          selectionActive={false}
          onSelectChange={() => undefined}
          onCardClick={setPreviewIssueId}
          onEditColumn={() => undefined}
          onDeleteColumn={() => undefined}
          onQuickCreate={async () => undefined}
          onSettled={refetch}
        />
      </div>

      <SprintFormModal
        open={editOpen}
        sprint={sprint}
        loading={savingEdit}
        onSubmit={async (values) => {
          setSavingEdit(true);
          try {
            await sprintApi.update(sprintId, {
              ...values,
              startDate: values.startDate || null,
              endDate: values.endDate || null,
            });
            setEditOpen(false);
            refetch();
          } catch (error) {
            messageHelper.error(getErrorMessage(error));
          } finally {
            setSavingEdit(false);
          }
        }}
        onCancel={() => setEditOpen(false)}
      />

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
