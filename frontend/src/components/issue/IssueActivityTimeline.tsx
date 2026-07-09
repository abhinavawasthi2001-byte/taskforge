'use client';

import { Flex, Typography } from 'antd';

import { EmptyState } from '@/components/ui/EmptyState';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { useIssueActivity } from '@/hooks/useIssueActivity';
import { describeIssueActivity } from '@/utils/describeIssueActivity.util';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface IssueActivityTimelineProps {
  issueId: string;
}

export function IssueActivityTimeline({ issueId }: IssueActivityTimelineProps) {
  const { data } = useIssueActivity(issueId);
  const items = data?.items ?? [];

  if (items.length === 0) {
    return <EmptyState description="No activity yet" />;
  }

  return (
    <Flex vertical gap={16}>
      {items.map((activity) => (
        <Flex key={activity.id} gap={10} align="flex-start">
          <UserAvatar user={activity.actor} size={28} />
          <Typography.Text style={{ fontSize: 13, flex: 1 }}>
            <Typography.Text strong>
              {activity.actor
                ? `${activity.actor.firstName} ${activity.actor.lastName}`
                : 'Someone'}
            </Typography.Text>{' '}
            {describeIssueActivity(activity)}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
            {formatRelativeTime(activity.createdAt)}
          </Typography.Text>
        </Flex>
      ))}
    </Flex>
  );
}
