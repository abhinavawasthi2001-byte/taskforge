'use client';

import { Flex, Typography } from 'antd';

import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import type { WorkspaceActivity } from '@/types/workspace.types';
import { describeWorkspaceActivity } from '@/utils/describeWorkspaceActivity.util';
import { DICEBEAR_FALLBACK_BORDER, resolveAvatarSrc } from '@/utils/dicebearAvatar.util';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface ActivityTimelineProps {
  activity: WorkspaceActivity[];
}

/** Chronological feed of workspace activity — created/archived/member changes, etc. */
export function ActivityTimeline({ activity }: ActivityTimelineProps) {
  if (activity.length === 0) {
    return <EmptyState description="No activity yet" />;
  }

  return (
    <Flex vertical gap={20}>
      {activity.map((item) => {
        const avatar = item.actor
          ? resolveAvatarSrc(item.actor.avatarUrl, `${item.actor.firstName} ${item.actor.lastName}`, 'initials')
          : null;

        return (
          <Flex key={item.id} gap={12} align="flex-start">
            <Avatar
              size={32}
              src={avatar?.src}
              style={{
                backgroundColor: item.actor ? undefined : 'var(--tf-color-bg-subtle)',
                color: item.actor ? undefined : 'var(--tf-color-text-tertiary)',
                border: avatar?.isFallback ? DICEBEAR_FALLBACK_BORDER : undefined,
                flexShrink: 0,
              }}
            >
              {item.actor ? undefined : '?'}
            </Avatar>
            <Typography.Text style={{ fontSize: 13.5, flex: 1 }}>
              <Typography.Text strong>
                {item.actor ? `${item.actor.firstName} ${item.actor.lastName}` : 'Someone'}
              </Typography.Text>{' '}
              {describeWorkspaceActivity(item)}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
              {formatRelativeTime(item.createdAt)}
            </Typography.Text>
          </Flex>
        );
      })}
    </Flex>
  );
}
