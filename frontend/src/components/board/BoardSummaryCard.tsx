'use client';

import { Flex, Typography } from 'antd';
import { Archive, LayoutGrid } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { Tag } from '@/components/ui/Tag';
import { FavoriteButton } from '@/components/project/FavoriteButton';
import { PinButton } from '@/components/project/PinButton';
import { UserAvatar } from '@/components/issue/UserAvatar';
import type { BoardListItem } from '@/types/board.types';

interface BoardSummaryCardProps {
  board: BoardListItem;
  onClick?: () => void;
  onToggleFavorite?: () => void;
  onTogglePin?: () => void;
}

const TYPE_LABEL: Record<BoardListItem['type'], string> = {
  kanban: 'Kanban',
  scrum: 'Scrum',
  personal: 'Personal',
  team: 'Team',
};

/** Grid card for the Boards List page — mirrors `WorkspaceCard`/`ProjectCard`'s layout family. */
export function BoardSummaryCard({ board, onClick, onToggleFavorite, onTogglePin }: BoardSummaryCardProps) {
  return (
    <Card
      hoverable
      onClick={onClick}
      style={{
        borderRadius: 'var(--tf-radius-card)',
        border: '1px solid var(--tf-color-border)',
        cursor: onClick ? 'pointer' : 'default',
      }}
      styles={{ body: { padding: 'var(--tf-space-5)' } }}
    >
      <Flex vertical gap={12}>
        <Flex align="center" justify="space-between">
          <Flex
            align="center"
            justify="center"
            style={{ width: 44, height: 44, borderRadius: 'var(--tf-radius-card)', background: board.color, flexShrink: 0 }}
          >
            <LayoutGrid size={20} color="#ffffff" />
          </Flex>
          <Flex align="center" gap={2}>
            {board.isArchived && (
              <Archive size={16} style={{ color: 'var(--tf-color-text-tertiary)', marginRight: 6 }} />
            )}
            {onToggleFavorite && (
              <FavoriteButton isFavorite={board.isFavorite} onToggle={onToggleFavorite} />
            )}
            {onTogglePin && <PinButton isPinned={board.isPinned} onToggle={onTogglePin} />}
          </Flex>
        </Flex>

        <Flex vertical gap={2}>
          <Typography.Text strong ellipsis style={{ fontSize: 15 }}>
            {board.name}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 12.5 }}>
            {board.description || 'No description'}
          </Typography.Text>
        </Flex>

        <Flex align="center" justify="space-between" gap={8}>
          <Flex align="center" gap={8} wrap="wrap">
            <Tag>{TYPE_LABEL[board.type]}</Tag>
            {board.visibility === 'private' && <Tag>Private</Tag>}
          </Flex>
          <UserAvatar user={board.owner} size={22} />
        </Flex>
      </Flex>
    </Card>
  );
}
