'use client';

import React, { useState, useCallback, useRef } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { boardApi } from '@/services/board.service';
import type { BoardColumnWithIssues, PopulatedIssue } from '@/types/board.types';
import KanbanColumn from './KanbanColumn';
import KanbanCard from './KanbanCard';
import EmptyBoard from './EmptyBoard';

interface KanbanBoardProps {
  boardId: string;
  columns: BoardColumnWithIssues[];
  canManage: boolean;
  onColumnsChange: (columns: BoardColumnWithIssues[]) => void;
  onIssueClick: (issue: PopulatedIssue) => void;
  onIssueContextMenu: (issue: PopulatedIssue, action: string) => void;
  onQuickCreate: (columnId: string, statusId: string, title: string) => void;
  onEditColumn: (column: BoardColumnWithIssues) => void;
  onDeleteColumn: (columnId: string) => void;
  onArchiveColumn: (columnId: string) => void;
  onAddColumn: () => void;
  compact?: boolean;
}

interface ActiveDragItem {
  issue: PopulatedIssue;
  positionId: string;
  sourceColumnId: string;
}

export default function KanbanBoard({
  boardId,
  columns,
  canManage,
  onColumnsChange,
  onIssueClick,
  onIssueContextMenu,
  onQuickCreate,
  onEditColumn,
  onDeleteColumn,
  onArchiveColumn,
  onAddColumn,
  compact = false,
}: KanbanBoardProps) {
  const [activeItem, setActiveItem] = useState<ActiveDragItem | null>(null);
  const queryClient = useQueryClient();
  const columnsRef = useRef(columns);
  columnsRef.current = columns;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6, // 6px movement before drag starts — prevents accidental drags on click
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const moveIssueMutation = useMutation({
    mutationFn: (payload: { issueId: string; targetColumnId: string; order: number }) =>
      boardApi.moveIssue(boardId, payload),
    onError: (_, __, context: { snapshot: BoardColumnWithIssues[] } | undefined) => {
      if (context?.snapshot) {
        onColumnsChange(context.snapshot);
      }
      message.error('Failed to move issue');
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (payload: { columnId: string; issueIds: string[] }) =>
      boardApi.reorderIssues(boardId, payload),
    onError: (_, __, context: { snapshot: BoardColumnWithIssues[] } | undefined) => {
      if (context?.snapshot) {
        onColumnsChange(context.snapshot);
      }
      message.error('Failed to reorder issues');
    },
  });

  const handleToggleCollapse = useCallback(
    (columnId: string, collapsed: boolean) => {
      onColumnsChange(
        columnsRef.current.map((col) =>
          col.id === columnId ? { ...col, isCollapsed: collapsed } : col,
        ),
      );
      boardApi.updateColumn(columnId, { isCollapsed: collapsed }).catch(() => {});
    },
    [onColumnsChange],
  );

  // ── Find which column owns a positionId ──────────────────────────────────
  const findColumnByPositionId = useCallback(
    (positionId: string): BoardColumnWithIssues | undefined => {
      return columnsRef.current.find((col) =>
        col.issues.some((i) => i.positionId === positionId),
      );
    },
    [],
  );

  const findColumnById = useCallback(
    (columnId: string): BoardColumnWithIssues | undefined => {
      return columnsRef.current.find(
        (col) => col.id === columnId || `column-${col.id}` === columnId,
      );
    },
    [],
  );

  // ── Drag Lifecycle ────────────────────────────────────────────────────────

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const { active } = event;
      const sourceColumn = findColumnByPositionId(active.id as string);
      if (!sourceColumn) return;

      const item = sourceColumn.issues.find((i) => i.positionId === active.id);
      if (!item) return;

      setActiveItem({
        issue: item.issue,
        positionId: active.id as string,
        sourceColumnId: sourceColumn.id,
      });
    },
    [findColumnByPositionId],
  );

  /**
   * onDragOver: fires when card hovers over a different droppable.
   * We do an immediate optimistic column transfer so the column fills/empties
   * visually while the user is still dragging — no need to wait for drag end.
   */
  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const { active, over } = event;
      if (!over || !activeItem) return;

      const activeId = active.id as string;
      const overId = over.id as string;

      const sourceCol = findColumnByPositionId(activeId);
      const targetCol =
        findColumnByPositionId(overId) ?? findColumnById(overId);

      if (!sourceCol || !targetCol || sourceCol.id === targetCol.id) return;

      // Move card from source to target column optimistically
      const activeIssueItem = sourceCol.issues.find((i) => i.positionId === activeId)!;
      const overIndex = targetCol.issues.findIndex((i) => i.positionId === overId);
      const insertAt = overIndex >= 0 ? overIndex : targetCol.issues.length;

      onColumnsChange(
        columnsRef.current.map((col) => {
          if (col.id === sourceCol.id) {
            return { ...col, issues: col.issues.filter((i) => i.positionId !== activeId) };
          }
          if (col.id === targetCol.id) {
            const newIssues = [...col.issues];
            newIssues.splice(insertAt, 0, activeIssueItem);
            return { ...col, issues: newIssues };
          }
          return col;
        }),
      );
    },
    [activeItem, findColumnByPositionId, findColumnById, onColumnsChange],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveItem(null);

      if (!over || !activeItem) return;

      const activeId = active.id as string;
      const overId = over.id as string;

      const currentCol = findColumnByPositionId(activeId);
      if (!currentCol) return;

      const snapshot = columnsRef.current.map((col) => ({ ...col, issues: [...col.issues] }));

      if (currentCol.id === activeItem.sourceColumnId) {
        // Same-column reorder
        const oldIndex = currentCol.issues.findIndex((i) => i.positionId === activeId);
        const newIndex = currentCol.issues.findIndex((i) => i.positionId === overId);

        if (oldIndex === newIndex) return;

        const reordered = arrayMove(currentCol.issues, oldIndex, newIndex);
        onColumnsChange(
          columnsRef.current.map((col) =>
            col.id === currentCol.id ? { ...col, issues: reordered } : col,
          ),
        );

        reorderMutation.mutate(
          {
            columnId: currentCol.id,
            issueIds: reordered.map((i) => i.issue._id ?? (i.issue as { id?: string }).id ?? ''),
          },
          { onError: (_, __, ctx) => ctx && onColumnsChange((ctx as { snapshot: BoardColumnWithIssues[] }).snapshot) },
        );
      } else {
        // Cross-column move — position already updated by onDragOver
        const targetIssues = currentCol.issues;
        const droppedIdx = targetIssues.findIndex((i) => i.positionId === activeId);

        // Compute float order using midpoint
        const prev = droppedIdx > 0 ? (droppedIdx - 1) * 1000 + 1000 : 0;
        const next =
          droppedIdx < targetIssues.length - 1
            ? (droppedIdx + 1) * 1000 + 1000
            : (targetIssues.length + 1) * 1000;
        const order = (prev + next) / 2;

        const issueId = activeItem.issue._id ?? (activeItem.issue as { id?: string }).id ?? '';

        moveIssueMutation.mutate(
          { issueId, targetColumnId: currentCol.id, order },
          { onError: (_, __, ctx) => ctx && onColumnsChange((ctx as { snapshot: BoardColumnWithIssues[] }).snapshot) },
        );
      }
    },
    [activeItem, findColumnByPositionId, onColumnsChange, moveIssueMutation, reorderMutation],
  );

  if (columns.length === 0) {
    return <EmptyBoard onAddColumn={onAddColumn} canManage={canManage} />;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="kanban-board">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            canManage={canManage}
            onIssueClick={onIssueClick}
            onIssueContextMenu={onIssueContextMenu}
            onQuickCreate={onQuickCreate}
            onEditColumn={onEditColumn}
            onDeleteColumn={onDeleteColumn}
            onArchiveColumn={onArchiveColumn}
            onToggleCollapse={handleToggleCollapse}
            compact={compact}
          />
        ))}

        {/* Add Column button */}
        {canManage && (
          <div className="kanban-board__add-column">
            <button onClick={onAddColumn} className="kanban-board__add-column-btn">
              + Add column
            </button>
          </div>
        )}
      </div>

      {/* Drag Overlay — renders a ghost card above everything during drag */}
      <DragOverlay dropAnimation={{ duration: 200, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
        {activeItem && (
          <KanbanCard
            issue={activeItem.issue}
            positionId={activeItem.positionId}
            isDragOverlay
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
