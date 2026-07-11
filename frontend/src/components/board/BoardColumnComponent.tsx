'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Flex, Typography } from 'antd';
import { ChevronDown, ChevronRight, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';

import { Dropdown } from '@/components/ui/Dropdown';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { BoardCardComponent } from '@/components/board/BoardCardComponent';
import { QuickCreateCard } from '@/components/board/QuickCreateCard';
import type { BoardCard, BoardColumnWithCards, CardDensityMode } from '@/types/board.types';
import type { ProjectLabel, ProjectPriority } from '@/types/project.types';

interface BoardColumnComponentProps {
  column: BoardColumnWithCards;
  density: CardDensityMode;
  canManage: boolean;
  prioritiesById: Map<string, ProjectPriority>;
  labelsById: Map<string, ProjectLabel>;
  selectedIds: Set<string>;
  selectionActive: boolean;
  onSelectChange: (issueId: string, selected: boolean) => void;
  onCardClick: (issueId: string) => void;
  onEditColumn: () => void;
  onDeleteColumn: () => void;
  onQuickCreate: (title: string) => Promise<void>;
}

/** The droppable card container is a SEPARATE registration from the column's own sortable header — see `KanbanBoard.tsx`'s doc comment on the id scheme used to tell "dragging a column" apart from "dragging a card" in one shared `DndContext`. */
export function BoardColumnComponent({
  column,
  density,
  canManage,
  prioritiesById,
  labelsById,
  selectedIds,
  selectionActive,
  onSelectChange,
  onCardClick,
  onEditColumn,
  onDeleteColumn,
  onQuickCreate,
}: BoardColumnComponentProps) {
  const [collapsed, setCollapsed] = useState(false);

  const sortable = useSortable({
    id: `column-${column.id}`,
    data: { type: 'column', columnId: column.id },
  });
  const dropzone = useDroppable({
    id: `dropzone-${column.id}`,
    data: { type: 'column-dropzone', columnId: column.id },
  });

  const overWip = column.wipLimit !== null && column.cards.length > column.wipLimit;
  const cardIds = column.cards.map((card: BoardCard) => card.id);

  return (
    <div
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
        opacity: sortable.isDragging ? 0.5 : 1,
        width: collapsed ? 48 : 300,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--tf-color-bg-page)',
        border: '1px solid var(--tf-color-border)',
        borderRadius: 'var(--tf-radius-card)',
        maxHeight: '100%',
      }}
    >
      <Flex
        align="center"
        justify="space-between"
        gap={6}
        style={{
          padding: '10px 10px',
          borderBottom: collapsed ? 'none' : '1px solid var(--tf-color-border)',
          cursor: canManage ? 'grab' : 'default',
        }}
        {...(canManage ? { ...sortable.attributes, ...sortable.listeners } : {})}
      >
        <IconButton
          size="small"
          icon={collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
          onClick={(event) => {
            event.stopPropagation();
            setCollapsed((value) => !value);
          }}
        />
        {!collapsed && (
          <>
            <Flex align="center" gap={6} style={{ flex: 1, minWidth: 0 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: column.color,
                  flexShrink: 0,
                }}
              />
              <Typography.Text strong ellipsis style={{ fontSize: 13 }}>
                {column.name}
              </Typography.Text>
            </Flex>
            <Typography.Text
              type={overWip ? 'danger' : 'secondary'}
              style={{ fontSize: 12, whiteSpace: 'nowrap' }}
            >
              {column.cards.length}
              {column.wipLimit !== null ? ` / ${column.wipLimit}` : ''}
            </Typography.Text>
            {canManage && (
              <Dropdown
                trigger={['click']}
                menu={{
                  items: [
                    { key: 'edit', label: 'Edit column' },
                    { key: 'delete', label: 'Delete column', danger: true },
                  ],
                  onClick: ({ key, domEvent }) => {
                    domEvent.stopPropagation();
                    if (key === 'edit') onEditColumn();
                    if (key === 'delete') onDeleteColumn();
                  },
                }}
              >
                <IconButton
                  size="small"
                  icon={<MoreHorizontal size={14} />}
                  onClick={(event) => event.stopPropagation()}
                />
              </Dropdown>
            )}
          </>
        )}
      </Flex>

      {!collapsed && (
        <div
          ref={dropzone.setNodeRef}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 8,
            background: dropzone.isOver ? 'var(--tf-color-primary-soft)' : undefined,
            minHeight: 60,
          }}
        >
          <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
            {column.cards.length === 0 ? (
              <EmptyState description="No issues" />
            ) : (
              column.cards.map((card) => (
                <BoardCardComponent
                  key={card.id}
                  card={card}
                  prioritiesById={prioritiesById}
                  labelsById={labelsById}
                  density={density}
                  selectable={selectionActive}
                  selected={selectedIds.has(card.id)}
                  onSelectChange={onSelectChange}
                  onClick={onCardClick}
                />
              ))
            )}
          </SortableContext>
          <QuickCreateCard onCreate={onQuickCreate} />
        </div>
      )}
    </div>
  );
}
