'use client';

import { AvatarGroup } from '@/components/ui/AvatarGroup';
import type { ProjectMemberUserSummary } from '@/types/project.types';
import { DICEBEAR_FALLBACK_BORDER, resolveAvatarSrc } from '@/utils/dicebearAvatar.util';

interface MemberAvatarGroupProps {
  users: ProjectMemberUserSummary[];
  max?: number;
  size?: number;
}

/** Overlapping avatar stack for a project's members — used on cards/headers where full rows don't fit. */
export function MemberAvatarGroup({ users, max = 4, size = 28 }: MemberAvatarGroupProps) {
  return (
    <AvatarGroup
      max={max}
      size={size}
      items={users.map((user) => {
        const { src, isFallback } = resolveAvatarSrc(
          user.avatarUrl,
          `${user.firstName} ${user.lastName}`,
          'initials',
        );
        return {
          key: user.id,
          tooltip: `${user.firstName} ${user.lastName}`,
          avatar: { src, style: isFallback ? { border: DICEBEAR_FALLBACK_BORDER } : undefined },
        };
      })}
    />
  );
}
