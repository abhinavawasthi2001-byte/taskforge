'use client';

import { Tooltip } from 'antd';

import { Avatar } from '@/components/ui/Avatar';

interface AssigneeAvatarProps {
  user: { firstName: string; lastName: string; avatarUrl: string | null } | null;
  size?: number | 'small' | 'large' | 'default';
}

export function AssigneeAvatar({ user, size = 'small' }: AssigneeAvatarProps) {
  if (!user) {
    return (
      <Tooltip title="Unassigned">
        <Avatar size={size} style={{ backgroundColor: '#bfbfbf', color: '#fff' }}>
          U
        </Avatar>
      </Tooltip>
    );
  }

  const name = `${user.firstName} ${user.lastName}`;
  return (
    <Tooltip title={`Assignee: ${name}`}>
      <Avatar src={user.avatarUrl} size={size}>
        {user.firstName[0].toUpperCase()}
      </Avatar>
    </Tooltip>
  );
}
