'use client';

import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Loader } from '@/components/ui/Loader';
import { confirmModal } from '@/components/ui/Modal';
import { messageHelper } from '@/components/ui/messageHelper';
import {
  BoardFilterPanel,
  BoardHeader,
  BoardToolbar,
  ColumnFormModal,
  KanbanBoard,
  SwimlaneBoardView,
  type BoardViewMode,
} from '@/components/board';
import { BulkActionsBar } from '@/components/issue/BulkActionsBar';
import { IssueQuickViewDrawer } from '@/components/issue/IssueQuickViewDrawer';
import { ConfirmationModal } from '@/components/workspace/ConfirmationModal';
import { ROUTES } from '@/constants/routes.constants';
import { useBoard } from '@/hooks/useBoard';
import { useBoardRealtime } from '@/hooks/useBoardRealtime';
import { useProject } from '@/hooks/useProject';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { useRecordRecentItem } from '@/hooks/useRecordRecentItem';
import { boardApi } from '@/services/board.service';
import { issueApi } from '@/services/issue.service';
import type { BoardCard, BoardColumnWithCards, BoardFilterCriteria, CardDensityMode, SwimlaneMode } from '@/types/board.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

function matchesCriteria(card: BoardCard, criteria: BoardFilterCriteria, search: string): boolean {
  if (search && !card.title.toLowerCase().includes(search.toLowerCase()) && !card.key.toLowerCase().includes(search.toLowerCase())) {
    return false;
  }
  if (criteria.assigneeIds?.length && !(card.assignee && criteria.assigneeIds.includes(card.assignee.id))) return false;
  if (criteria.reporterIds?.length && !criteria.reporterIds.includes(card.reporterId)) return false;
  if (criteria.statusIds?.length && !criteria.statusIds.includes(card.statusId)) return false;
  if (criteria.priorityIds?.length && !(card.priorityId && criteria.priorityIds.includes(card.priorityId))) return false;
  if (criteria.labelIds?.length && !card.labelIds.some((id) => criteria.labelIds!.includes(id))) return false;
  if (criteria.types?.length && !criteria.types.includes(card.type)) return false;
  if (criteria.overdue && !(card.dueDate && new Date(card.dueDate) < new Date())) return false;
  return true;
}

export default function KanbanBoardPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
  }>();
  const router = useRouter();
  const { data: project } = useProject(projectId);
  const { data, isLoading, refetch } = useBoard(boardId);
  const { prioritiesById, labelsById, statuses, priorities, labels } = useProjectTaxonomy(projectId);
  const { data: membersPage } = useProjectMembers(projectId, { limit: 100 });
  useBoardRealtime(projectId, boardId);
  useRecordRecentItem(workspaceId, 'board', boardId);

  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<BoardViewMode>('kanban');
  const [swimlane, setSwimlane] = useState<SwimlaneMode>('none');
  const [density, setDensity] = useState<CardDensityMode>('detailed');
  const [criteria, setCriteria] = useState<BoardFilterCriteria>({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectionActive, setSelectionActive] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [previewIssueId, setPreviewIssueId] = useState<string | null>(null);
  const [deleteBoardOpen, setDeleteBoardOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState<BoardColumnWithCards | null>(null);
  const [createColumnOpen, setCreateColumnOpen] = useState(false);
  const [savingColumn, setSavingColumn] = useState(false);

  const canManageBoard = project?.myPermissions.includes('board:manage') ?? false;
  const canMoveIssues = project?.myPermissions.includes('board:move_issue') ?? false;
  const members = membersPage?.items.map((member) => member.user) ?? [];

  const activeFilterCount = Object.values(criteria).filter((value) =>
    Array.isArray(value) ? value.length > 0 : value !== undefined && value !== false,
  ).length;

  const filteredColumns = useMemo<BoardColumnWithCards[]>(() => {
    if (!data) return [];
    return data.columns.map((column) => ({
      ...column,
      cards: column.cards.filter((card) => matchesCriteria(card, criteria, search)),
    }));
  }, [data, criteria, search]);

  if (isLoading || !data) {
    return <Loader />;
  }

  const { board } = data;

  const handleSelectChange = (issueId: string, selected: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (selected) next.add(issueId);
      else next.delete(issueId);
      return next;
    });
  };

  const handleQuickCreate = async (columnId: string, title: string) => {
    await issueApi.create({ projectId, title, type: 'task' });
    // The new issue has no board position yet — placing it needs the created id, so re-fetch, find it, then place it.
    const created = await issueApi.list({ workspaceId, projectId, sort: 'recent_created', limit: 1 });
    const issue = created.items[0];
    if (issue) {
      await boardApi.moveIssue(boardId, { issueIds: [issue.id], toColumnId: columnId });
    }
    refetch();
  };

  const handleDeleteColumn = (columnId: string) => {
    confirmModal({
      title: 'Delete this column?',
      content: 'Its cards move to the Backlog — nothing is deleted.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: () =>
        boardApi
          .deleteColumn(columnId)
          .then(() => refetch())
          .catch((error) => messageHelper.error(getErrorMessage(error))),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 140px)' }}>
      <BoardHeader
        board={board}
        workspaceId={workspaceId}
        projectId={projectId}
        active="board"
        canManage={canManageBoard}
        onToggleFavorite={() => boardApi.toggleFavorite(boardId).then(() => refetch())}
        onTogglePin={() => boardApi.togglePin(boardId).then(() => refetch())}
        onDuplicate={() =>
          boardApi
            .duplicate(boardId)
            .then((copy) => {
              messageHelper.success('Board duplicated');
              router.push(ROUTES.projectBoard(workspaceId, projectId, copy.id));
            })
            .catch((error) => messageHelper.error(getErrorMessage(error)))
        }
        onArchive={() =>
          (board.isArchived ? boardApi.restore(boardId) : boardApi.archive(boardId))
            .then(() => refetch())
            .catch((error) => messageHelper.error(getErrorMessage(error)))
        }
        onDelete={() => setDeleteBoardOpen(true)}
      />

      <BoardToolbar
        search={search}
        onSearchChange={setSearch}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        swimlane={swimlane}
        onSwimlaneChange={setSwimlane}
        density={density}
        onDensityChange={setDensity}
        activeFilterCount={activeFilterCount}
        onOpenFilters={() => setFilterOpen(true)}
        selectionActive={selectionActive}
        onToggleSelection={() => {
          setSelectionActive((value) => !value);
          setSelectedIds(new Set());
        }}
      />

      {canManageBoard && viewMode === 'kanban' && (
        <Button
          icon={<Plus size={14} />}
          onClick={() => setCreateColumnOpen(true)}
          style={{ alignSelf: 'flex-start', marginBottom: 12 }}
        >
          Add column
        </Button>
      )}

      {selectionActive && selectedIds.size > 0 && (
        <BulkActionsBar
          selectedIds={[...selectedIds]}
          statuses={statuses}
          priorities={priorities}
          onDone={() => {
            setSelectedIds(new Set());
            refetch();
          }}
        />
      )}

      <div style={{ flex: 1, minHeight: 0 }}>
        {viewMode === 'kanban' && swimlane === 'none' && (
          <KanbanBoard
            boardId={boardId}
            columns={filteredColumns}
            density={density}
            canManageBoard={canManageBoard}
            canMoveIssues={canMoveIssues}
            prioritiesById={prioritiesById}
            labelsById={labelsById}
            selectedIds={selectedIds}
            selectionActive={selectionActive}
            onSelectChange={handleSelectChange}
            onCardClick={setPreviewIssueId}
            onEditColumn={(columnId) =>
              setEditingColumn(filteredColumns.find((c) => c.id === columnId) ?? null)
            }
            onDeleteColumn={handleDeleteColumn}
            onQuickCreate={handleQuickCreate}
            onSettled={refetch}
          />
        )}
        {viewMode === 'kanban' && swimlane !== 'none' && (
          <SwimlaneBoardView
            columns={filteredColumns}
            swimlane={swimlane}
            density={density}
            prioritiesById={prioritiesById}
            labelsById={labelsById}
            onCardClick={setPreviewIssueId}
          />
        )}
        {(viewMode === 'list' || viewMode === 'table') && (
          <SwimlaneBoardView
            columns={filteredColumns}
            swimlane="none"
            density={viewMode === 'table' ? 'compact' : 'detailed'}
            prioritiesById={prioritiesById}
            labelsById={labelsById}
            onCardClick={setPreviewIssueId}
          />
        )}
      </div>

      <BoardFilterPanel
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        criteria={criteria}
        onChange={setCriteria}
        members={members}
        statuses={statuses}
        priorities={priorities}
        labels={labels}
        onSaveAsFilter={(name) =>
          boardApi
            .createFilter(boardId, { name, criteria })
            .then(() => messageHelper.success('Filter saved'))
            .catch((error) => messageHelper.error(getErrorMessage(error)))
        }
      />

      <ColumnFormModal
        open={createColumnOpen || editingColumn !== null}
        column={editingColumn}
        statuses={statuses}
        loading={savingColumn}
        onSubmit={async (values) => {
          setSavingColumn(true);
          try {
            if (editingColumn) {
              await boardApi.updateColumn(editingColumn.id, values);
            } else {
              await boardApi.createColumn(boardId, values);
            }
            setCreateColumnOpen(false);
            setEditingColumn(null);
            refetch();
          } catch (error) {
            messageHelper.error(getErrorMessage(error));
          } finally {
            setSavingColumn(false);
          }
        }}
        onCancel={() => {
          setCreateColumnOpen(false);
          setEditingColumn(null);
        }}
      />

      <ConfirmationModal
        open={deleteBoardOpen}
        title="Delete this board?"
        description="This cannot be undone. Columns and card placements on this board are removed — the issues themselves are not."
        confirmText={board.name}
        confirmLabel="Delete board"
        onConfirm={() =>
          boardApi
            .remove(boardId)
            .then(() => {
              messageHelper.success('Board deleted');
              router.push(ROUTES.projectBoards(workspaceId, projectId));
            })
            .catch((error) => messageHelper.error(getErrorMessage(error)))
        }
        onCancel={() => setDeleteBoardOpen(false)}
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
