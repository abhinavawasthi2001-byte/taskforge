'use client';

import { Checkbox, Flex } from 'antd';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { Select } from '@/components/ui/Select';
import { BoardCardOverlay, BoardHeader } from '@/components/board';
import { IssueQuickViewDrawer } from '@/components/issue/IssueQuickViewDrawer';
import { useBoard } from '@/hooks/useBoard';
import { useBoardBacklog } from '@/hooks/useBoardBacklog';
import { useBoardRealtime } from '@/hooks/useBoardRealtime';
import { useProject } from '@/hooks/useProject';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { boardApi } from '@/services/board.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/**
 * "Drag To Board" from the spec is implemented as an explicit "Move to
 * column" action here rather than literal cross-page drag — the Backlog
 * and Kanban board are separate routes, so there's no shared drag
 * surface to drop onto. See docs/phase-6-boards.md.
 */
export default function BoardBacklogPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
  }>();
  const { data: project } = useProject(projectId);
  const { data: board, refetch: refetchBoard } = useBoard(boardId);
  const { prioritiesById, labelsById } = useProjectTaxonomy(projectId);
  useBoardRealtime(projectId, boardId);

  const [searchInput, setSearchInput] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [targetColumnId, setTargetColumnId] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [previewIssueId, setPreviewIssueId] = useState<string | null>(null);

  const { data: backlog, isLoading, refetch } = useBoardBacklog(boardId, searchInput);

  const canManage = project?.myPermissions.includes('board:manage') ?? false;

  if (!board) return null;

  const toggleSelect = (issueId: string, selected: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (selected) next.add(issueId);
      else next.delete(issueId);
      return next;
    });
  };

  const handleMove = async () => {
    if (!targetColumnId || selectedIds.size === 0) return;
    setMoving(true);
    try {
      await boardApi.moveIssue(boardId, { issueIds: [...selectedIds], toColumnId: targetColumnId });
      messageHelper.success(`Moved ${selectedIds.size} issue(s) to the board`);
      setSelectedIds(new Set());
      setTargetColumnId(null);
      refetch();
      refetchBoard();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setMoving(false);
    }
  };

  return (
    <div>
      <BoardHeader
        board={board.board}
        workspaceId={workspaceId}
        projectId={projectId}
        active="backlog"
        canManage={canManage}
        onToggleFavorite={() => boardApi.toggleFavorite(boardId).then(() => refetchBoard())}
        onTogglePin={() => boardApi.togglePin(boardId).then(() => refetchBoard())}
      />

      <Flex gap={10} align="center" style={{ marginBottom: 12 }}>
        <Input
          placeholder="Search backlog…"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          style={{ width: 240 }}
          allowClear
        />
        {selectedIds.size > 0 && (
          <>
            <Select
              value={targetColumnId ?? undefined}
              onChange={setTargetColumnId}
              placeholder="Move to column…"
              style={{ width: 200 }}
              options={board.board.columns.map((column) => ({ value: column.id, label: column.name }))}
            />
            <Button type="primary" loading={moving} disabled={!targetColumnId} onClick={handleMove}>
              Move {selectedIds.size} to board
            </Button>
            <Button type="text" onClick={() => setSelectedIds(new Set())}>
              Clear selection
            </Button>
          </>
        )}
      </Flex>

      {isLoading ? (
        <ListRowsSkeleton rows={6} avatarSize={22} lines={1} />
      ) : !backlog || backlog.items.length === 0 ? (
        <EmptyState description="Backlog is empty" />
      ) : (
        <Flex vertical gap={0}>
          {backlog.items.map((card) => (
            <Flex key={card.id} align="center" gap={10}>
              <Checkbox
                checked={selectedIds.has(card.id)}
                onChange={(event) => toggleSelect(card.id, event.target.checked)}
              />
              <div style={{ flex: 1 }} onClick={() => setPreviewIssueId(card.id)}>
                <BoardCardOverlay
                  card={card}
                  prioritiesById={prioritiesById}
                  labelsById={labelsById}
                  density="compact"
                  interactive
                />
              </div>
            </Flex>
          ))}
        </Flex>
      )}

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
