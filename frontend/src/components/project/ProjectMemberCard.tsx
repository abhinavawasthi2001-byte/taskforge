'use client';

import { Flex, Typography } from 'antd';

import { Avatar } from '@/components/ui/Avatar';
import type { ProjectMemberUserSummary } from '@/types/project.types';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

interface ProjectMemberCardProps {
  user: ProjectMemberUserSummary;
}

/** Compact avatar + name + email — the standard "who" cell for project member rows. */
export function ProjectMemberCard({ user }: ProjectMemberCardProps) {
  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

  return (
    <Flex align="center" gap={10}>
      <Avatar
        src={resolveAvatarUrl(user.avatarUrl)}
        style={{ backgroundColor: 'var(--tf-color-primary)', flexShrink: 0 }}
      >
        {initials}
      </Avatar>
      <Flex vertical style={{ minWidth: 0 }}>
        <Typography.Text strong ellipsis style={{ fontSize: 13.5 }}>
          {user.firstName} {user.lastName}
        </Typography.Text>
        <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
          {user.email}
        </Typography.Text>
      </Flex>
    </Flex>
  );
}
