'use client';

import { Flex, Typography } from 'antd';
import { Rocket } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { ReleaseStatusBadge } from '@/components/release/ReleaseStatusBadge';
import type { Release } from '@/types/release.types';

function formatDate(isoDate: string | null): string | null {
  return isoDate ? new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : null;
}

interface ReleaseSummaryCardProps {
  release: Release;
  onClick?: () => void;
}

/** Grid card for the Release List page — mirrors `BoardSummaryCard`/`SprintSummaryCard`'s layout family. */
export function ReleaseSummaryCard({ release, onClick }: ReleaseSummaryCardProps) {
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
            <Rocket size={20} color="#ffffff" />
          </Flex>
          <ReleaseStatusBadge status={release.status} />
        </Flex>

        <Flex vertical gap={2}>
          <Typography.Text strong ellipsis style={{ fontSize: 15 }}>
            {release.name}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 12.5 }}>
            {release.version}
          </Typography.Text>
        </Flex>

        <Flex align="center" justify="space-between" gap={8}>
          <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
            {release.issueCount} issue{release.issueCount === 1 ? '' : 's'}
          </Typography.Text>
          {release.targetDate && (
            <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
              Target {formatDate(release.targetDate)}
            </Typography.Text>
          )}
        </Flex>
      </Flex>
    </Card>
  );
}
