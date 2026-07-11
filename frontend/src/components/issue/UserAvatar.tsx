'use client';

import { Tooltip } from 'antd';

import { Avatar } from '@/components/ui/Avatar';
import type { UserSummary } from '@/types/issue.types';
import { DICEBEAR_FALLBACK_BORDER, resolveAvatarSrc } from '@/utils/dicebearAvatar.util';

interface UserAvatarProps {
  user: UserSummary | null;
  size?: number;
  showTooltip?: boolean;
}

/** Shared avatar for assignee/reporter/watchers/comment authors/time-log users — `null` renders an "Unassigned" placeholder. Falls back to a DiceBear "initials" avatar (seeded on the user's name, so it's stable across renders) when there's no uploaded photo. */
export function UserAvatar({ user, size = 24, showTooltip = true }: UserAvatarProps) {
  const resolved = user ? resolveAvatarSrc(user.avatarUrl, `${user.firstName} ${user.lastName}`, 'initials') : null;

  const avatar = (
    <Avatar
      size={size}
      src={resolved?.src}
      style={{
        backgroundColor: user ? undefined : 'var(--tf-color-bg-subtle)',
        color: user ? undefined : 'var(--tf-color-text-tertiary)',
        border: resolved?.isFallback ? DICEBEAR_FALLBACK_BORDER : undefined,
        flexShrink: 0,
      }}
    >
      {user ? undefined : '?'}
    </Avatar>
  );

  if (!showTooltip) return avatar;

  return (
    <Tooltip title={user ? `${user.firstName} ${user.lastName}` : 'Unassigned'}>{avatar}</Tooltip>
  );
}
