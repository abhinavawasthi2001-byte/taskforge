'use client';

import React, { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Dropdown, Tag, Avatar, Tooltip, Badge } from 'antd';
import {
  GripVertical,
  CalendarDays,
  MessageSquare,
  Paperclip,
  CheckSquare,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Minus,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import type { MenuProps } from 'antd';
import type { PopulatedIssue } from '@/types/board.types';

interface KanbanCardProps {
  issue: PopulatedIssue;
  positionId: string;
  isDragOverlay?: boolean;
  onContextMenu?: (issue: PopulatedIssue, action: string) => void;
  onClick?: (issue: PopulatedIssue) => void;
  compact?: boolean;
}

function getPriorityIcon(priority: { name: string; color: string } | string) {
  const name = typeof priority === 'string' ? '' : priority.name?.toLowerCase() ?? '';
  const color = typeof priority === 'string' ? '#64748b' : priority.color;
  if (name.includes('critical') || name.includes('urgent')) return <ChevronUp size={12} style={{ color }} />;
  if (name.includes('high')) return <ArrowUp size={12} style={{ color }} />;
  if (name.includes('medium')) return <Minus size={12} style={{ color }} />;
  if (name.includes('low')) return <ArrowDown size={12} style={{ color }} />;
  return <ChevronDown size={12} style={{ color: '#94a3b8' }} />;
}

function getIssueTypeIcon(issueType: string) {
  const typeColors: Record<string, string> = {
    bug: '#ef4444',
    story: '#8b5cf6',
    epic: '#f59e0b',
    task: '#3b82f6',
    subtask: '#64748b',
    hotfix: '#dc2626',
    feature_request: '#10b981',
    improvement: '#06b6d4',
    research: '#a855f7',
    spike: '#f97316',
    support: '#6366f1',
  };
  const color = typeColors[issueType] ?? '#64748b';
  return (
    <span
      style={{
        display: 'inline-block',
        width: 8,
        height: 8,
        borderRadius: issueType === 'bug' ? 2 : '50%',
        background: color,
        flexShrink: 0,
      }}
    />
  );
}

function isOverdue(dueDate: string | null): boolean {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date();
}

const KanbanCard = memo(function KanbanCard({
  issue,
  positionId,
  isDragOverlay = false,
  onContextMenu,
  onClick,
  compact = false,
}: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: positionId,
    data: { issue, type: 'card' },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: isDragOverlay ? undefined : transition,
    opacity: isDragging && !isDragOverlay ? 0.4 : 1,
    cursor: isDragOverlay ? 'grabbing' : 'pointer',
  };

  const priority = typeof issue.priorityId === 'object' ? issue.priorityId : null;
  const assignee = issue.assigneeId;
  const labels = Array.isArray(issue.labels) ? issue.labels : [];
  const overdue = isOverdue(issue.dueDate);

  const contextMenuItems: MenuProps['items'] = [
    {
      key: 'open',
      label: 'Open issue',
      onClick: () => onClick?.(issue),
    },
    { type: 'divider' as const },
    { key: 'copy-link', label: 'Copy link', onClick: () => onContextMenu?.(issue, 'copy-link') },
    { key: 'duplicate', label: 'Duplicate', onClick: () => onContextMenu?.(issue, 'duplicate') },
    { type: 'divider' as const },
    { key: 'archive', label: 'Archive', onClick: () => onContextMenu?.(issue, 'archive') },
    { key: 'delete', label: 'Delete', danger: true, onClick: () => onContextMenu?.(issue, 'delete') },
  ];

  const card = (
    <div
      ref={setNodeRef}
      style={style}
      className={`kanban-card${isDragOverlay ? ' kanban-card--overlay' : ''}${compact ? ' kanban-card--compact' : ''}`}
      onClick={() => !isDragging && onClick?.(issue)}
    >
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="kanban-card__drag-handle"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical size={14} />
      </div>

      {/* Card body */}
      <div className="kanban-card__body">
        {/* Header: issue key + type + priority */}
        <div className="kanban-card__header">
          <div className="kanban-card__meta">
            {getIssueTypeIcon(issue.issueType)}
            <span className="kanban-card__key">{issue.key}</span>
            {priority && (
              <Tooltip title={priority.name}>
                {getPriorityIcon(issue.priorityId)}
              </Tooltip>
            )}
          </div>
          {overdue && (
            <Tooltip title="Overdue">
              <AlertCircle size={12} className="kanban-card__overdue" />
            </Tooltip>
          )}
        </div>

        {/* Title */}
        <p className="kanban-card__title">{issue.title}</p>

        {/* Labels */}
        {!compact && labels.length > 0 && (
          <div className="kanban-card__labels">
            {labels.slice(0, 3).map((label) => (
              <Tag
                key={typeof label === 'string' ? label : label._id}
                style={{
                  background: typeof label === 'object' ? `${label.color}22` : undefined,
                  color: typeof label === 'object' ? label.color : undefined,
                  border: `1px solid ${typeof label === 'object' ? `${label.color}44` : '#334155'}`,
                  borderRadius: 4,
                  fontSize: 10,
                  padding: '0 5px',
                  marginBottom: 0,
                  lineHeight: '18px',
                }}
              >
                {typeof label === 'object' ? label.name : label}
              </Tag>
            ))}
            {labels.length > 3 && (
              <Tag style={{ fontSize: 10, padding: '0 5px', lineHeight: '18px' }}>
                +{labels.length - 3}
              </Tag>
            )}
          </div>
        )}

        {/* Footer: points + due date + assignee + indicators */}
        <div className="kanban-card__footer">
          <div className="kanban-card__footer-left">
            {issue.storyPoints !== null && (
              <Badge
                count={issue.storyPoints}
                style={{
                  background: '#1e293b',
                  color: '#94a3b8',
                  fontSize: 10,
                  boxShadow: 'none',
                  border: '1px solid #334155',
                }}
              />
            )}
            {issue.dueDate && (
              <span className={`kanban-card__due${overdue ? ' kanban-card__due--overdue' : ''}`}>
                <CalendarDays size={10} />
                {new Date(issue.dueDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            )}
          </div>
          <div className="kanban-card__footer-right">
            <span className="kanban-card__indicator">
              <MessageSquare size={10} />
            </span>
            <span className="kanban-card__indicator">
              <Paperclip size={10} />
            </span>
            <span className="kanban-card__indicator">
              <CheckSquare size={10} />
            </span>
            {assignee ? (
              <Tooltip title={`${assignee.firstName} ${assignee.lastName}`}>
                <Avatar
                  size={20}
                  src={assignee.avatarUrl}
                  style={{
                    background: '#6366f1',
                    fontSize: 9,
                    flexShrink: 0,
                  }}
                >
                  {assignee.firstName[0]}
                </Avatar>
              </Tooltip>
            ) : (
              <Avatar size={20} style={{ background: '#1e293b', border: '1px dashed #475569' }} />
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
      {card}
    </Dropdown>
  );
});

export default KanbanCard;
