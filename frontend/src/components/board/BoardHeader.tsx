'use client';

import React from 'react';
import { Avatar, Tooltip, Button, Dropdown, Tag } from 'antd';
import {
  Star,
  Pin,
  Settings,
  MoreHorizontal,
  Archive,
  Copy,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import type { Board } from '@/types/board.types';
import type { MenuProps } from 'antd';

interface BoardHeaderProps {
  board: Board;
  canManage: boolean;
  onFavorite: () => void;
  onPin: () => void;
  onSettings: () => void;
  onArchive: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const BOARD_TYPE_COLORS: Record<string, string> = {
  kanban: '#6366f1',
  scrum: '#3b82f6',
  personal: '#10b981',
  team: '#f59e0b',
};

export default function BoardHeader({
  board,
  canManage,
  onFavorite,
  onPin,
  onSettings,
  onArchive,
  onDuplicate,
  onDelete,
}: BoardHeaderProps) {
  const menuItems: MenuProps['items'] = [
    { key: 'duplicate', label: 'Duplicate board', icon: <Copy size={13} />, onClick: onDuplicate },
    { type: 'divider' as const },
    { key: 'archive', label: 'Archive', icon: <Archive size={13} />, onClick: onArchive },
    ...(canManage
      ? [
          { type: 'divider' as const },
          {
            key: 'delete',
            label: 'Delete board',
            icon: <Trash2 size={13} />,
            danger: true,
            onClick: onDelete,
          },
        ]
      : []),
  ];

  return (
    <div className="board-header">
      {/* Board icon + name */}
      <div className="board-header__identity">
        <div
          className="board-header__icon"
          style={{ background: `${board.color}22`, border: `1px solid ${board.color}44` }}
        >
          {board.icon ?? '📋'}
        </div>
        <div>
          <div className="board-header__name-row">
            <h1 className="board-header__name">{board.name}</h1>
            <Tag
              style={{
                background: `${BOARD_TYPE_COLORS[board.boardType] ?? '#6366f1'}22`,
                color: BOARD_TYPE_COLORS[board.boardType] ?? '#6366f1',
                border: `1px solid ${BOARD_TYPE_COLORS[board.boardType] ?? '#6366f1'}44`,
                fontSize: 11,
              }}
            >
              {board.boardType.toUpperCase()}
            </Tag>
            {board.isArchived && (
              <Tag color="orange" style={{ fontSize: 11 }}>
                ARCHIVED
              </Tag>
            )}
          </div>
          {board.description && (
            <p className="board-header__desc">{board.description}</p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="board-header__actions">
        <Tooltip title={(board as { isFavorite?: boolean }).isFavorite ? 'Unfavorite' : 'Favorite'}>
          <Button
            size="small"
            icon={
              <Star
                size={14}
                fill={(board as { isFavorite?: boolean }).isFavorite ? '#f59e0b' : 'none'}
                color={(board as { isFavorite?: boolean }).isFavorite ? '#f59e0b' : '#94a3b8'}
              />
            }
            onClick={onFavorite}
            type="text"
          />
        </Tooltip>

        <Tooltip title={(board as { isPinned?: boolean }).isPinned ? 'Unpin' : 'Pin'}>
          <Button
            size="small"
            icon={
              <Pin
                size={14}
                fill={(board as { isPinned?: boolean }).isPinned ? '#6366f1' : 'none'}
                color={(board as { isPinned?: boolean }).isPinned ? '#6366f1' : '#94a3b8'}
              />
            }
            onClick={onPin}
            type="text"
          />
        </Tooltip>

        {canManage && (
          <Tooltip title="Settings">
            <Button
              size="small"
              icon={<Settings size={14} />}
              onClick={onSettings}
              type="text"
            />
          </Tooltip>
        )}

        <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
          <Button size="small" icon={<MoreHorizontal size={14} />} type="text" />
        </Dropdown>
      </div>
    </div>
  );
}
