'use client';

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, horizontalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Flex } from 'antd';
import { useEffect, useRef, useState } from 'react';

import { messageHelper } from '@/components/ui/messageHelper';
import { EmptyState } from '@/components/ui/EmptyState';
import { BoardCardOverlay } from '@/components/board/BoardCardComponent';
import { BoardColumnComponent } from '@/components/board/BoardColumnComponent';
import { boardApi } from '@/services/board.service';
import type { BoardCard, BoardColumnWithCards, CardDensityMode } from '@/types/board.types';
import type { ProjectLabel, ProjectPriority } from '@/types/project.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

interface KanbanBoardProps {
  boardId: string;
  columns: BoardColumnWithCards[];
  density: CardDensityMode;
  canManageBoard: boolean;
  canMoveIssues: boolean;
  prioritiesById: Map<string, ProjectPriority>;
  labelsById: Map<string, ProjectLabel>;
  selectedIds: Set<string>;
  selectionActive: boolean;
  onSelectChange: (issueId: string, selected: boolean) => void;
  onCardClick: (issueId: string) => void;
  onEditColumn: (columnId: string) => void;
  onDeleteColumn: (columnId: string) => void;
  onQuickCreate: (columnId: string, title: string) => Promise<void>;
  /** Re-syncs from the server after a drag either succeeds or fails — matches this app's established "mutate, then refetch" convention rather than hand-patching the query cache. */
  onSettled: () => void;
}

function findColumnIdForCard(columns: BoardColumnWithCards[], cardId: string): string | null {
  return columns.find((column) => column.cards.some((card) => card.id === cardId))?.id ?? null;
}

/**
 * One `DndContext` handles BOTH column drag (horizontal reorder) and
 * card drag (within/across columns) — distinguished via each draggable's
 * `data.type` (`'column'` vs `'card'`), rather than two separate
 * contexts, since dnd-kit only fires one drag interaction at a time
 * anyway and a shared context is what lets a card be dropped onto an
 * EMPTY column (a column-level droppable, not just a card's own
 * `SortableContext`, which has no drop target when it has zero items).
 * See docs/phase-6-boards.md's "Drag & Drop Architecture" section.
 */
export function KanbanBoard({
  boardId,
  columns: serverColumns,
  density,
  canManageBoard,
  canMoveIssues,
  prioritiesById,
  labelsById,
  selectedIds,
  selectionActive,
  onSelectChange,
  onCardClick,
  onEditColumn,
  onDeleteColumn,
  onQuickCreate,
  onSettled,
}: KanbanBoardProps) {
  const [columns, setColumns] = useState(serverColumns);
  const [activeCard, setActiveCard] = useState<BoardCard | null>(null);
  const isDraggingRef = useRef(false);

  // A background refetch (realtime event, window refocus, even the one our
  // own drop triggers) can land WHILE a drag is still in progress — resyncing
  // from the server mid-drag would blow away `handleDragOver`'s in-progress
  // reorder and make the drag look like it "isn't doing anything." Skipping
  // the resync until the drag actually ends avoids that race.
  useEffect(() => {
    if (!isDraggingRef.current) setColumns(serverColumns);
  }, [serverColumns]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!canMoveIssues) {
    // Read-only board: render columns without a DndContext at all, rather than a context whose drags always no-op.
    return (
      <Flex gap={12} align="flex-start" style={{ overflowX: 'auto', paddingBottom: 12, height: '100%' }}>
        {columns.map((column) => (
          <BoardColumnComponent
            key={column.id}
            column={column}
            density={density}
            canManage={false}
            prioritiesById={prioritiesById}
            labelsById={labelsById}
            selectedIds={selectedIds}
            selectionActive={selectionActive}
            onSelectChange={onSelectChange}
            onCardClick={onCardClick}
            onEditColumn={() => onEditColumn(column.id)}
            onDeleteColumn={() => onDeleteColumn(column.id)}
            onQuickCreate={(title) => onQuickCreate(column.id, title)}
          />
        ))}
      </Flex>
    );
  }

  const handleDragStart = (event: DragStartEvent) => {
    isDraggingRef.current = true;
    const data = event.active.data.current as { type?: string; card?: BoardCard } | undefined;
    if (data?.type === 'card' && data.card) setActiveCard(data.card);
  };

  /** Live cross-column preview — moves the dragged card into the hovered column/position immediately, so the drop feels smooth instead of only "snapping" on release. */
  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeData = active.data.current as { type?: string } | undefined;
    if (activeData?.type !== 'card') return;

    const activeId = active.id.toString();
    const overData = over.data.current as
      | { type?: string; columnId?: string; card?: BoardCard }
      | undefined;
    const fromColumnId = findColumnIdForCard(columns, activeId);
    // 'column' (the column's own draggable header/wrapper) and 'column-dropzone'
    // (its card-list container) both carry `columnId` — hovering the column
    // ANYWHERE while dragging a card should count as targeting it, not just
    // its inner dropzone specifically (closestCenter can resolve to either).
    const toColumnId =
      overData?.type === 'column-dropzone' || overData?.type === 'column'
        ? (overData.columnId ?? null)
        : overData?.type === 'card'
          ? findColumnIdForCard(columns, over.id.toString())
          : null;
    if (!fromColumnId || !toColumnId) return;

    setColumns((prev) => {
      const fromIndex = prev.findIndex((c) => c.id === fromColumnId);
      const toIndex = prev.findIndex((c) => c.id === toColumnId);
      if (fromIndex === -1 || toIndex === -1) return prev;

      const card = prev[fromIndex]!.cards.find((c) => c.id === activeId);
      if (!card) return prev;

      if (fromColumnId === toColumnId) {
        const overIndex = prev[toIndex]!.cards.findIndex((c) => c.id === over.id.toString());
        const activeIndex = prev[toIndex]!.cards.findIndex((c) => c.id === activeId);
        if (overIndex === -1 || activeIndex === -1 || overIndex === activeIndex) return prev;
        const next = [...prev];
        next[toIndex] = { ...next[toIndex]!, cards: arrayMove(next[toIndex]!.cards, activeIndex, overIndex) };
        return next;
      }

      const next = [...prev];
      next[fromIndex] = {
        ...next[fromIndex]!,
        cards: next[fromIndex]!.cards.filter((c) => c.id !== activeId),
      };
      const overIndex =
        overData?.type === 'card' ? next[toIndex]!.cards.findIndex((c) => c.id === over.id.toString()) : -1;
      const insertAt = overIndex === -1 ? next[toIndex]!.cards.length : overIndex;
      const updatedCards = [...next[toIndex]!.cards];
      updatedCards.splice(insertAt, 0, { ...card, columnId: toColumnId });
      next[toIndex] = { ...next[toIndex]!, cards: updatedCards };
      return next;
    });
  };

  /** Escape (or any other cancelled drag) never fires `onDragEnd` — without this, `isDraggingRef` would stay stuck `true` and the board would never resync from the server again. */
  const handleDragCancel = () => {
    setActiveCard(null);
    isDraggingRef.current = false;
    setColumns(serverColumns);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCard(null);
    isDraggingRef.current = false;
    if (!over) return;

    const activeData = active.data.current as { type?: string; columnId?: string } | undefined;

    if (activeData?.type === 'column') {
      const overData = over.data.current as { type?: string } | undefined;
      if (overData?.type !== 'column' || active.id === over.id) return;
      const fromIndex = columns.findIndex((c) => `column-${c.id}` === active.id);
      const toIndex = columns.findIndex((c) => `column-${c.id}` === over.id);
      if (fromIndex === -1 || toIndex === -1) return;
      const reordered = arrayMove(columns, fromIndex, toIndex);
      setColumns(reordered);
      try {
        await boardApi.reorderColumns(
          boardId,
          reordered.map((c) => c.id),
        );
      } catch (error) {
        messageHelper.error(getErrorMessage(error));
      } finally {
        onSettled();
      }
      return;
    }

    if (activeData?.type !== 'card') return;
    const activeId = active.id.toString();
    const toColumnId = findColumnIdForCard(columns, activeId);
    if (!toColumnId) return;

    const targetColumn = columns.find((c) => c.id === toColumnId)!;
    const indexInColumn = targetColumn.cards.findIndex((c) => c.id === activeId);
    const beforeIssueId = targetColumn.cards[indexInColumn + 1]?.id ?? null;

    const issueIds = selectedIds.has(activeId) && selectedIds.size > 1 ? [...selectedIds] : [activeId];

    try {
      await boardApi.moveIssue(boardId, { issueIds, toColumnId, beforeIssueId });
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      onSettled();
    }
  };

  if (columns.length === 0) {
    return <EmptyState description="This board has no columns yet" />;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext
        items={columns.map((c) => `column-${c.id}`)}
        strategy={horizontalListSortingStrategy}
      >
        <Flex gap={12} align="flex-start" style={{ overflowX: 'auto', paddingBottom: 12, height: '100%' }}>
          {columns.map((column) => (
            <BoardColumnComponent
              key={column.id}
              column={column}
              density={density}
              canManage={canManageBoard}
              prioritiesById={prioritiesById}
              labelsById={labelsById}
              selectedIds={selectedIds}
              selectionActive={selectionActive}
              onSelectChange={onSelectChange}
              onCardClick={onCardClick}
              onEditColumn={() => onEditColumn(column.id)}
              onDeleteColumn={() => onDeleteColumn(column.id)}
              onQuickCreate={(title) => onQuickCreate(column.id, title)}
            />
          ))}
        </Flex>
      </SortableContext>

      <DragOverlay>
        {activeCard ? (
          <BoardCardOverlay card={activeCard} prioritiesById={prioritiesById} labelsById={labelsById} density={density} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
