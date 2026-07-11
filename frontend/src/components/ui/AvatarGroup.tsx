'use client';

import { Avatar as AntAvatar, Tooltip, type AvatarProps } from 'antd';
import type { ReactNode } from 'react';

export interface AvatarGroupItem {
  key: string;
  tooltip?: ReactNode;
  avatar: AvatarProps;
  fallback?: ReactNode;
}

export interface AvatarGroupProps {
  items: AvatarGroupItem[];
  max?: number;
  size?: number | 'small' | 'default' | 'large';
}

/**
 * Thin wrapper around antd's `Avatar.Group` — every stacked-avatar surface
 * in the app (project member lists, watcher lists, assignee groups) ends up
 * re-deriving the same overlap/max-count/tooltip behavior by hand
 * (`project/MemberAvatarGroup` did this directly against antd). This is the
 * one place that pattern lives now; `MemberAvatarGroup` renders through it.
 */
export function AvatarGroup({ items, max = 4, size = 28 }: AvatarGroupProps) {
  return (
    <AntAvatar.Group max={{ count: max, style: { color: 'var(--tf-color-primary)' } }} size={size}>
      {items.map(({ key, tooltip, avatar, fallback }) => {
        const node = (
          <AntAvatar key={key} style={{ backgroundColor: 'var(--tf-color-primary)' }} {...avatar}>
            {fallback}
          </AntAvatar>
        );
        return tooltip ? (
          <Tooltip key={key} title={tooltip}>
            {node}
          </Tooltip>
        ) : (
          node
        );
      })}
    </AntAvatar.Group>
  );
}
