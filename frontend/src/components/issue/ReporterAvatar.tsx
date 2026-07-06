'use client';

import { Tooltip } from 'antd';

import { Avatar } from '@/components/ui/Avatar';

interface ReporterAvatarProps {
  user: { firstName: string; lastName: string; avatarUrl: string | null } | null;
  size?: number | 'small' | 'large' | 'default';
}

export function ReporterAvatar({ user, size = 'small' }: ReporterAvatarProps) {
  if (!user) {
    return (
      <Tooltip title="Unknown Reporter">
        <Avatar size={size} style={{ backgroundColor: '#bfbfbf', color: '#fff' }}>
          ?
        </Avatar>
      </Tooltip>
    );
  }

  const name = `${user.firstName} ${user.lastName}`;
  return (
    <Tooltip title={`Reporter: ${name}`}>
      <Avatar src={user.avatarUrl} size={size}>
        {user.firstName[0].toUpperCase()}
      </Avatar>
    </Tooltip>
  );
}
