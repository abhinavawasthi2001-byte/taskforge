'use client';

import React, { memo, useState, useCallback } from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { Button, Input, Dropdown, Tooltip, Badge, Popconfirm } from 'antd';
import {
  Plus,
  MoreHorizontal,
  ChevronRight,
  ChevronDown,
  Pencil,
  Trash2,
  Archive,
  Settings2,
} from 'lucide-react';
import type { MenuProps } from 'antd';
import type { BoardColumnWithIssues, PopulatedIssue } from '@/types/board.types';
import KanbanCard from './KanbanCard';
import QuickCreateCard from './QuickCreateCard';
import EmptyColumn from './EmptyColumn';

interface KanbanColumnProps {
  column: BoardColumnWithIssues;
  canManage: boolean;
  onIssueClick: (issue: PopulatedIssue) => void;
  onIssueContextMenu: (issue: PopulatedIssue, action: string) => void;
  onQuickCreate: (columnId: string, statusId: string, title: string) => void;
  onEditColumn: (column: BoardColumnWithIssues) => void;
  onDeleteColumn: (columnId: string) => void;
  onArchiveColumn: (columnId: string) => void;
  onToggleCollapse: (columnId: string, collapsed: boolean) => void;
  compact?: boolean;
}

const KanbanColumn = memo(function KanbanColumn({
  column,
  canManage,
  onIssueClick,
  onIssueContextMenu,
  onQuickCreate,
  onEditColumn,
  onDeleteColumn,
  onArchiveColumn,
  onToggleCollapse,
  compact = false,
}: KanbanColumnProps) {
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editName, setEditName] = useState(column.name);

  const { setNodeRef, isOver } = useDroppable({
    id: `column-${column.id}`,
    data: { columnId: column.id, type: 'column' },
  });

  const sortableIds = column.issues.map((i) => i.positionId);
  const issueCount = column.issues.length;
  const wipExceeded = column.wipLimit !== null && issueCount > column.wipLimit;

  const menuItems: MenuProps['items'] = [
    {
      key: 'edit',
      label: 'Edit column',
      icon: <Pencil size={13} />,
      onClick: () => onEditColumn(column),
    },
    {
      key: 'archive',
      label: 'Archive column',
      icon: <Archive size={13} />,
      onClick: () => onArchiveColumn(column.id),
    },
    { type: 'divider' as const },
    {
      key: 'delete',
      label: 'Delete column',
      icon: <Trash2 size={13} />,
      danger: true,
      onClick: () => onDeleteColumn(column.id),
    },
  ];

  const handleNameSave = useCallback(() => {
    setIsEditingName(false);
    if (editName.trim() && editName !== column.name) {
      onEditColumn({ ...column, name: editName });
    }
  }, [editName, column, onEditColumn]);

  return (
    <div
      className={`kanban-column${column.isCollapsed ? ' kanban-column--collapsed' : ''}${isOver ? ' kanban-column--drop-over' : ''}`}
    >
      {/* Column Header */}
      <div className="kanban-column__header" style={{ borderTop: `3px solid ${column.color}` }}>
        <div className="kanban-column__header-left">
          <button
            className="kanban-column__collapse-btn"
            onClick={() => onToggleCollapse(column.id, !column.isCollapsed)}
          >
            {column.isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
          </button>

          {isEditingName && canManage ? (
            <Input
              size="small"
              value={editName}
              autoFocus
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleNameSave}
              onPressEnter={handleNameSave}
              style={{ width: 120, fontSize: 13 }}
            />
          ) : (
            <span
              className="kanban-column__name"
              onDoubleClick={() => canManage && setIsEditingName(true)}
            >
              {column.name}
            </span>
          )}

          <span
            className={`kanban-column__count${wipExceeded ? ' kanban-column__count--exceeded' : ''}`}
          >
            {issueCount}
            {column.wipLimit && (
              <Tooltip title={`WIP limit: ${column.wipLimit}`}>
                <span style={{ color: wipExceeded ? '#ef4444' : '#64748b', marginLeft: 2 }}>
                  /{column.wipLimit}
                </span>
              </Tooltip>
            )}
          </span>

          {column.isDoneColumn && (
            <Badge
              count="DONE"
              style={{
                background: '#10b981',
                fontSize: 9,
                height: 16,
                lineHeight: '16px',
                padding: '0 5px',
              }}
            />
          )}
        </div>

        <div className="kanban-column__header-right">
          <Tooltip title="Add issue">
            <button
              className="kanban-column__add-btn"
              onClick={() => setShowQuickCreate(true)}
            >
              <Plus size={14} />
            </button>
          </Tooltip>

          {canManage && (
            <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
              <button className="kanban-column__menu-btn">
                <MoreHorizontal size={14} />
              </button>
            </Dropdown>
          )}
        </div>
      </div>

      {/* Column Body */}
      {!column.isCollapsed && (
        <div
          ref={setNodeRef}
          className={`kanban-column__body${isOver ? ' kanban-column__body--over' : ''}`}
        >
          <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
            {column.issues.length === 0 && !showQuickCreate ? (
              <EmptyColumn onAdd={() => setShowQuickCreate(true)} />
            ) : (
              column.issues.map((item) => (
                <KanbanCard
                  key={item.positionId}
                  issue={item.issue}
                  positionId={item.positionId}
                  onContextMenu={onIssueContextMenu}
                  onClick={onIssueClick}
                  compact={compact}
                />
              ))
            )}
          </SortableContext>

          {showQuickCreate && (
            <QuickCreateCard
              onSubmit={(title) => {
                onQuickCreate(column.id, column.statusId, title);
                setShowQuickCreate(false);
              }}
              onCancel={() => setShowQuickCreate(false)}
            />
          )}

          {!showQuickCreate && column.issues.length > 0 && (
            <button
              className="kanban-column__quick-add"
              onClick={() => setShowQuickCreate(true)}
            >
              <Plus size={12} />
              Add issue
            </button>
          )}
        </div>
      )}
    </div>
  );
});

export default KanbanColumn;
