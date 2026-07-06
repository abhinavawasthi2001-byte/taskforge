'use client';

import React, { memo } from 'react';
import { Tag, Avatar, Dropdown, Button, Tooltip } from 'antd';
import {
  ExternalLink,
  Copy,
  Archive,
  Trash2,
  Star,
  Pin,
  LayoutGrid,
} from 'lucide-react';
import type { Board } from '@/types/board.types';
import type { MenuProps } from 'antd';
import Link from 'next/link';

interface BoardCardProps {
  board: Board;
  workspaceId: string;
  projectId: string;
  onFavorite: (boardId: string) => void;
  onArchive: (boardId: string) => void;
  onDuplicate: (boardId: string) => void;
  onDelete: (boardId: string) => void;
}

const TYPE_LABELS: Record<string, string> = {
  kanban: 'Kanban',
  scrum: 'Scrum',
  personal: 'Personal',
  team: 'Team',
};

const TYPE_COLORS: Record<string, string> = {
  kanban: '#6366f1',
  scrum: '#3b82f6',
  personal: '#10b981',
  team: '#f59e0b',
};

const BoardCard = memo(function BoardCard({
  board,
  workspaceId,
  projectId,
  onFavorite,
  onArchive,
  onDuplicate,
  onDelete,
}: BoardCardProps) {
  const href = `/workspaces/${workspaceId}/projects/${projectId}/boards/${board.id}`;

  const menuItems: MenuProps['items'] = [
    { key: 'open', label: 'Open board', icon: <ExternalLink size={13} /> },
    { type: 'divider' as const },
    { key: 'duplicate', label: 'Duplicate', icon: <Copy size={13} />, onClick: () => onDuplicate(board.id) },
    { key: 'favorite', label: (board as { isFavorite?: boolean }).isFavorite ? 'Unfavorite' : 'Favorite', icon: <Star size={13} />, onClick: () => onFavorite(board.id) },
    { type: 'divider' as const },
    { key: 'archive', label: 'Archive', icon: <Archive size={13} />, onClick: () => onArchive(board.id) },
    { key: 'delete', label: 'Delete', icon: <Trash2 size={13} />, danger: true, onClick: () => onDelete(board.id) },
  ];

  const typeColor = TYPE_COLORS[board.boardType] ?? '#6366f1';

  return (
    <div
      className="board-card"
      style={{ borderTop: `3px solid ${board.color}` }}
    >
      {/* Header */}
      <div className="board-card__header">
        <div className="board-card__icon" style={{ background: `${board.color}22` }}>
          {board.icon ?? <LayoutGrid size={18} color={board.color} />}
        </div>
        <div className="board-card__actions">
          <Tooltip title={(board as { isFavorite?: boolean }).isFavorite ? 'Unfavorite' : 'Favorite'}>
            <Button
              type="text"
              size="small"
              icon={
                <Star
                  size={13}
                  fill={(board as { isFavorite?: boolean }).isFavorite ? '#f59e0b' : 'none'}
                  color={(board as { isFavorite?: boolean }).isFavorite ? '#f59e0b' : '#64748b'}
                />
              }
              onClick={(e) => { e.preventDefault(); onFavorite(board.id); }}
            />
          </Tooltip>
          <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
            <Button
              type="text"
              size="small"
              icon={<span style={{ fontSize: 16, color: '#64748b' }}>⋯</span>}
              onClick={(e) => e.preventDefault()}
            />
          </Dropdown>
        </div>
      </div>

      {/* Name & type */}
      <Link href={href} className="board-card__name">
        {board.name}
      </Link>

      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
        <Tag
          style={{
            background: `${typeColor}22`,
            color: typeColor,
            border: `1px solid ${typeColor}44`,
            fontSize: 10,
            borderRadius: 4,
          }}
        >
          {TYPE_LABELS[board.boardType]}
        </Tag>
        {board.isArchived && <Tag color="orange" style={{ fontSize: 10 }}>Archived</Tag>}
        {(board as { isPinned?: boolean }).isPinned && (
          <Tag style={{ fontSize: 10, color: '#6366f1', background: '#6366f122', border: '1px solid #6366f144' }}>
            Pinned
          </Tag>
        )}
      </div>

      {board.description && (
        <p className="board-card__desc">{board.description}</p>
      )}

      {/* Footer */}
      <div className="board-card__footer">
        <span className="board-card__meta">
          Updated {new Date(board.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>
        <Link href={href} className="board-card__open-btn">
          Open →
        </Link>
      </div>
    </div>
  );
});

export default BoardCard;
