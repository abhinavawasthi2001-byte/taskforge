'use client';

import { Tooltip } from 'antd';

import { Avatar } from '@/components/ui/Avatar';
import type { UserSummary } from '@/types/issue.types';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

interface UserAvatarProps {
  user: UserSummary | null;
  size?: number;
  showTooltip?: boolean;
}

/** Shared avatar for assignee/reporter/watchers/comment authors/time-log users — `null` renders an "Unassigned" placeholder. */
export function UserAvatar({ user, size = 24, showTooltip = true }: UserAvatarProps) {
  const avatar = (
    <Avatar
      size={size}
      src={user ? resolveAvatarUrl(user.avatarUrl) : undefined}
      style={{
        backgroundColor: user ? 'var(--tf-color-primary)' : 'var(--tf-color-bg-subtle)',
        color: user ? undefined : 'var(--tf-color-text-tertiary)',
        flexShrink: 0,
      }}
    >
      {user ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase() : '?'}
    </Avatar>
  );

  if (!showTooltip) return avatar;

  return (
    <Tooltip title={user ? `${user.firstName} ${user.lastName}` : 'Unassigned'}>{avatar}</Tooltip>
  );
}
