'use client';

import { Flex, Typography } from 'antd';
import { Copy, MoreHorizontal, Pin, Star, Trash2 } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { Dropdown } from '@/components/ui/Dropdown';
import { Tag } from '@/components/ui/Tag';
import type { SavedSearch } from '@/types/search.types';

interface SavedSearchCardProps {
  savedSearch: SavedSearch;
  onRun: () => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onToggleFavorite?: () => void;
  onTogglePin?: () => void;
}

/** A saved query — doubles as the spec's "Saved View Card." */
export function SavedSearchCard({
  savedSearch,
  onRun,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleFavorite,
  onTogglePin,
}: SavedSearchCardProps) {
  return (
    <Card
      hoverable
      onClick={onRun}
      style={{
        borderRadius: 'var(--tf-radius-card)',
        border: '1px solid var(--tf-color-border)',
        cursor: 'pointer',
      }}
      styles={{ body: { padding: 'var(--tf-space-5)' } }}
    >
      <Flex vertical gap={8}>
        <Flex align="center" justify="space-between">
          <Typography.Text strong ellipsis style={{ fontSize: 14.5 }}>
            {savedSearch.name}
          </Typography.Text>
          <Flex align="center" gap={2} onClick={(event) => event.stopPropagation()}>
            {onToggleFavorite && (
              <button
                type="button"
                onClick={onToggleFavorite}
                aria-label={savedSearch.isFavorite ? 'Unfavorite' : 'Favorite'}
                style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 4, lineHeight: 0 }}
              >
                <Star
                  size={15}
                  fill={savedSearch.isFavorite ? 'var(--tf-color-warning)' : 'none'}
                  color={savedSearch.isFavorite ? 'var(--tf-color-warning)' : 'var(--tf-color-text-tertiary)'}
                />
              </button>
            )}
            {onTogglePin && (
              <button
                type="button"
                onClick={onTogglePin}
                aria-label={savedSearch.isPinned ? 'Unpin' : 'Pin'}
                style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 4, lineHeight: 0 }}
              >
                <Pin
                  size={15}
                  fill={savedSearch.isPinned ? 'var(--tf-color-primary)' : 'none'}
                  color={savedSearch.isPinned ? 'var(--tf-color-primary)' : 'var(--tf-color-text-tertiary)'}
                />
              </button>
            )}
            {(onEdit || onDuplicate || onDelete) && (
              <Dropdown
                trigger={['click']}
                menu={{
                  items: [
                    onEdit ? { key: 'edit', label: 'Edit' } : null,
                    onDuplicate ? { key: 'duplicate', label: 'Duplicate', icon: <Copy size={13} /> } : null,
                    onDelete
                      ? { key: 'delete', label: 'Delete', danger: true, icon: <Trash2 size={13} /> }
                      : null,
                  ].filter((item) => item !== null),
                  onClick: ({ key, domEvent }) => {
                    domEvent.stopPropagation();
                    if (key === 'edit') onEdit?.();
                    if (key === 'duplicate') onDuplicate?.();
                    if (key === 'delete') onDelete?.();
                  },
                }}
              >
                <button
                  type="button"
                  onClick={(event) => event.stopPropagation()}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 4, lineHeight: 0 }}
                  aria-label="More actions"
                >
                  <MoreHorizontal size={15} color="var(--tf-color-text-tertiary)" />
                </button>
              </Dropdown>
            )}
          </Flex>
        </Flex>

        <Typography.Text
          type="secondary"
          ellipsis
          style={{ fontSize: 12.5, fontFamily: 'var(--tf-font-mono, monospace)' }}
        >
          {savedSearch.queryString || '(matches everything)'}
        </Typography.Text>

        <Flex gap={6}>
          {savedSearch.visibility === 'workspace' && <Tag>Shared with workspace</Tag>}
          {savedSearch.projectId && <Tag>Project-scoped</Tag>}
        </Flex>
      </Flex>
    </Card>
  );
}
