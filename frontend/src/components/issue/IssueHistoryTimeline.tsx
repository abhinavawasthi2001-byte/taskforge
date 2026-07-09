'use client';

import { Flex, Typography } from 'antd';

import { EmptyState } from '@/components/ui/EmptyState';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { useIssueHistory } from '@/hooks/useIssueActivity';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface IssueHistoryTimelineProps {
  issueId: string;
}

/** The spec's "AUDIT LOG" — field-level old/new-value diffs, distinct from the sentence-based Activity tab. */
export function IssueHistoryTimeline({ issueId }: IssueHistoryTimelineProps) {
  const { data } = useIssueHistory(issueId);
  const items = data?.items ?? [];

  if (items.length === 0) {
    return <EmptyState description="No history yet" />;
  }

  return (
    <Flex vertical gap={16}>
      {items.map((entry) => (
        <Flex key={entry.id} gap={10} align="flex-start">
          <UserAvatar user={entry.actor} size={28} />
          <Flex vertical gap={4} style={{ flex: 1 }}>
            <Flex align="center" gap={8}>
              <Typography.Text strong style={{ fontSize: 13 }}>
                {entry.actor ? `${entry.actor.firstName} ${entry.actor.lastName}` : 'Someone'}
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
                {formatRelativeTime(entry.createdAt)}
              </Typography.Text>
            </Flex>
            <Flex vertical gap={2}>
              {entry.changes.map((change, index) => (
                <Typography.Text key={index} style={{ fontSize: 12.5 }}>
                  Changed <Typography.Text code>{change.field}</Typography.Text> from{' '}
                  <Typography.Text delete>{change.oldValueDisplay ?? '—'}</Typography.Text> to{' '}
                  <Typography.Text strong>{change.newValueDisplay ?? '—'}</Typography.Text>
                </Typography.Text>
              ))}
            </Flex>
          </Flex>
        </Flex>
      ))}
    </Flex>
  );
}
