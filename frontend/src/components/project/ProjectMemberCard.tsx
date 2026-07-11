'use client';

import { Flex, Typography } from 'antd';

import { Avatar } from '@/components/ui/Avatar';
import type { ProjectMemberUserSummary } from '@/types/project.types';
import { DICEBEAR_FALLBACK_BORDER, resolveAvatarSrc } from '@/utils/dicebearAvatar.util';

interface ProjectMemberCardProps {
  user: ProjectMemberUserSummary;
}

/** Compact avatar + name + email — the standard "who" cell for project member rows. */
export function ProjectMemberCard({ user }: ProjectMemberCardProps) {
  const { src, isFallback } = resolveAvatarSrc(user.avatarUrl, `${user.firstName} ${user.lastName}`, 'initials');

  return (
    <Flex align="center" gap={8}>
      <Avatar src={src} style={{ border: isFallback ? DICEBEAR_FALLBACK_BORDER : undefined, flexShrink: 0 }} />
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
