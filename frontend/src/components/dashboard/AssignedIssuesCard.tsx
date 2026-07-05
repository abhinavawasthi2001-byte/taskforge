'use client';

import { Flex, Typography } from 'antd';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { messageHelper } from '@/components/ui/messageHelper';
import { Tag } from '@/components/ui/Tag';
import type { AccentColor, AssignedIssue, IssueStatus, IssueType } from '@/types/dashboard.types';
import { getAccentColorTokens } from '@/utils/accentColor.util';

const ISSUE_TYPE_ACCENT: Record<IssueType, AccentColor> = {
  BUG: 'danger',
  TASK: 'info',
  FEAT: 'purple',
  STORY: 'success',
};

const ISSUE_STATUS_ACCENT: Record<IssueStatus, AccentColor | null> = {
  'To Do': null,
  'In Progress': 'info',
  'In Review': 'warning',
  Done: 'success',
  Blocked: 'danger',
};

function Pill({ label, accent }: { label: string; accent: AccentColor | null }) {
  const tokens = accent ? getAccentColorTokens(accent) : null;

  return (
    <Tag
      style={{
        margin: 0,
        border: 'none',
        borderRadius: 6,
        fontWeight: 600,
        fontSize: 11,
        background: tokens?.soft ?? 'var(--tf-color-bg-surface-hover)',
        color: tokens?.color ?? 'var(--tf-color-text-secondary)',
      }}
    >
      {label}
    </Tag>
  );
}

interface AssignedIssuesCardProps {
  issues: AssignedIssue[];
}

export function AssignedIssuesCard({ issues }: AssignedIssuesCardProps) {
  return (
    <DashboardCard
      title="My Assigned Issues"
      extra={
        <Typography.Link
          onClick={() => messageHelper.info('The Issues page is coming in a later phase.')}
        >
          See all
        </Typography.Link>
      }
    >
      <Flex vertical gap={18}>
        {issues.map((issue) => (
          <Flex key={issue.id} vertical gap={6}>
            <Flex align="center" gap={8}>
              <Pill label={issue.type} accent={ISSUE_TYPE_ACCENT[issue.type]} />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {issue.key}
              </Typography.Text>
            </Flex>
            <Flex align="center" justify="space-between" gap={8}>
              <Typography.Text style={{ fontSize: 13.5, flex: 1 }}>{issue.title}</Typography.Text>
              <Pill label={issue.status} accent={ISSUE_STATUS_ACCENT[issue.status]} />
            </Flex>
          </Flex>
        ))}
      </Flex>
    </DashboardCard>
  );
}
