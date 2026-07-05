'use client';

import { Avatar as AntAvatar, Tooltip } from 'antd';

import type { ProjectMemberUserSummary } from '@/types/project.types';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

interface MemberAvatarGroupProps {
  users: ProjectMemberUserSummary[];
  max?: number;
  size?: number;
}

/** Overlapping avatar stack for a project's members — used on cards/headers where full rows don't fit. */
export function MemberAvatarGroup({ users, max = 4, size = 28 }: MemberAvatarGroupProps) {
  return (
    <AntAvatar.Group max={{ count: max, style: { color: 'var(--tf-color-primary)' } }} size={size}>
      {users.map((user) => (
        <Tooltip key={user.id} title={`${user.firstName} ${user.lastName}`}>
          <AntAvatar
            src={resolveAvatarUrl(user.avatarUrl)}
            style={{ backgroundColor: 'var(--tf-color-primary)' }}
          >
            {`${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase()}
          </AntAvatar>
        </Tooltip>
      ))}
    </AntAvatar.Group>
  );
}
