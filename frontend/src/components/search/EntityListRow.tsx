'use client';

import { Flex, Typography } from 'antd';
import {
  Bug,
  FolderKanban,
  Kanban,
  ListTodo,
  Rocket,
  Zap,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Tag } from '@/components/ui/Tag';

const ENTITY_ICON: Record<string, LucideIcon> = {
  issue: ListTodo,
  project: FolderKanban,
  board: Kanban,
  sprint: Zap,
  release: Rocket,
  savedSearch: Bug,
};

interface EntityListRowProps {
  entityType: string;
  title: string;
  subtitle: string;
  isStale: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
}

/** Shared row shape for Favorites/Pinned/Recently-Viewed lists — the spec's "Favorite Card"/"Pinned Card," generalized across entity types rather than three near-identical components. */
export function EntityListRow({
  entityType,
  title,
  subtitle,
  isStale,
  onClick,
  onRemove,
  removeLabel = 'Remove',
}: EntityListRowProps) {
  const Icon = ENTITY_ICON[entityType] ?? ListTodo;

  return (
    <Flex
      align="center"
      gap={10}
      onClick={isStale ? undefined : onClick}
      style={{
        padding: '10px 12px',
        borderRadius: 'var(--tf-radius-control)',
        border: '1px solid var(--tf-color-border)',
        cursor: isStale ? 'default' : 'pointer',
        opacity: isStale ? 0.6 : 1,
      }}
    >
      <Icon size={16} color="var(--tf-color-text-tertiary)" />
      <Flex vertical style={{ minWidth: 0, flex: 1 }}>
        <Typography.Text ellipsis style={{ fontSize: 13.5 }}>
          {title}
        </Typography.Text>
        <Typography.Text type="secondary" ellipsis style={{ fontSize: 11.5 }}>
          {subtitle}
        </Typography.Text>
      </Flex>
      <Tag>{entityType}</Tag>
      {isStale && (
        <Typography.Text type="secondary" style={{ fontSize: 11 }}>
          Deleted
        </Typography.Text>
      )}
      {onRemove && (
        <Button
          type="text"
          size="small"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
        >
          {removeLabel}
        </Button>
      )}
    </Flex>
  );
}
