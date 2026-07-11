'use client';

import { Flex, Typography } from 'antd';
import { Zap } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import { SprintStatusBadge } from '@/components/sprint/SprintStatusBadge';
import type { Sprint } from '@/types/sprint.types';

function formatDate(isoDate: string | null): string | null {
  return isoDate ? new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : null;
}

interface SprintSummaryCardProps {
  sprint: Sprint;
  onClick?: () => void;
}

/** Grid card for the Sprint List page — mirrors `BoardSummaryCard`'s layout family. */
export function SprintSummaryCard({ sprint, onClick }: SprintSummaryCardProps) {
  const percentComplete =
    sprint.totalStoryPoints > 0
      ? Math.round((sprint.completedStoryPoints / sprint.totalStoryPoints) * 100)
      : 0;
  const start = formatDate(sprint.startDate);
  const end = formatDate(sprint.endDate);

  return (
    <Card
      hoverable
      onClick={onClick}
      style={{
        borderRadius: 'var(--tf-radius-card)',
        border: '1px solid var(--tf-color-border)',
        cursor: onClick ? 'pointer' : 'default',
      }}
      styles={{ body: { padding: 'var(--tf-space-5)' } }}
    >
      <Flex vertical gap={12}>
        <Flex align="center" justify="space-between">
          <Flex
            align="center"
            justify="center"
            style={{
              width: 44,
              height: 44,
              borderRadius: 'var(--tf-radius-card)',
              background: 'var(--tf-color-primary)',
              flexShrink: 0,
            }}
          >
            <Zap size={20} color="#ffffff" />
          </Flex>
          <SprintStatusBadge status={sprint.status} />
        </Flex>

        <Flex vertical gap={2}>
          <Typography.Text strong ellipsis style={{ fontSize: 15 }}>
            {sprint.name}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 12.5 }}>
            {sprint.goal || 'No goal set'}
          </Typography.Text>
        </Flex>

        {(start || end) && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {start ?? '—'} – {end ?? '—'}
          </Typography.Text>
        )}

        <Flex vertical gap={4}>
          <Flex align="center" justify="space-between">
            <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
              {sprint.issueCount} issue{sprint.issueCount === 1 ? '' : 's'}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
              {sprint.completedStoryPoints}/{sprint.totalStoryPoints} pts
            </Typography.Text>
          </Flex>
          <Progress percent={percentComplete} showInfo={false} size="small" />
        </Flex>
      </Flex>
    </Card>
  );
}
