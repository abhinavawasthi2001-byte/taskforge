'use client';

import { Flex, Typography } from 'antd';

import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import type { ProjectActivity } from '@/types/project.types';
import { describeProjectActivity } from '@/utils/describeProjectActivity.util';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

interface ProjectActivityTimelineProps {
  activity: ProjectActivity[];
}

/** Chronological feed of project activity — created/archived/member changes, etc. */
export function ProjectActivityTimeline({ activity }: ProjectActivityTimelineProps) {
  if (activity.length === 0) {
    return <EmptyState description="No activity yet" />;
  }

  return (
    <Flex vertical gap={20}>
      {activity.map((item) => {
        const initials = item.actor
          ? `${item.actor.firstName[0] ?? ''}${item.actor.lastName[0] ?? ''}`.toUpperCase()
          : '?';

        return (
          <Flex key={item.id} gap={12} align="flex-start">
            <Avatar
              size={32}
              src={item.actor ? resolveAvatarUrl(item.actor.avatarUrl) : undefined}
              style={{ backgroundColor: 'var(--tf-color-primary)', flexShrink: 0 }}
            >
              {initials}
            </Avatar>
            <Typography.Text style={{ fontSize: 13.5, flex: 1 }}>
              <Typography.Text strong>
                {item.actor ? `${item.actor.firstName} ${item.actor.lastName}` : 'Someone'}
              </Typography.Text>{' '}
              {describeProjectActivity(item)}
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
