'use client';

import { Flex, Typography } from 'antd';

import { Avatar } from '@/components/ui/Avatar';
import type { WorkspaceMemberUserSummary } from '@/types/workspace.types';
import { DICEBEAR_FALLBACK_BORDER, resolveAvatarSrc } from '@/utils/dicebearAvatar.util';

interface MemberCardProps {
  user: WorkspaceMemberUserSummary;
}

/** Compact avatar + name + email — the standard "who" cell for member/invitation rows. */
export function MemberCard({ user }: MemberCardProps) {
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
