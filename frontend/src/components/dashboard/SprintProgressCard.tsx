'use client';

import { Flex, Typography } from 'antd';
import { Clock } from 'lucide-react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Progress } from '@/components/ui/Progress';
import { Tag } from '@/components/ui/Tag';
import type { SprintSummary } from '@/types/dashboard.types';

type SprintStatKey = 'totalIssues' | 'completed' | 'inProgress' | 'toDo' | 'blocked';

const STATS: Array<{ key: SprintStatKey; label: string; accent?: string }> = [
  { key: 'totalIssues', label: 'Total Issues' },
  { key: 'completed', label: 'Completed', accent: 'var(--tf-color-success)' },
  { key: 'inProgress', label: 'In Progress', accent: 'var(--tf-color-info)' },
  { key: 'toDo', label: 'To Do' },
  { key: 'blocked', label: 'Blocked', accent: 'var(--tf-color-danger)' },
];

interface SprintProgressCardProps {
  sprint: SprintSummary;
}

export function SprintProgressCard({ sprint }: SprintProgressCardProps) {
  return (
    <DashboardCard title="Sprint Progress">
      <Flex vertical gap={20}>
        <Flex align="center" justify="space-between" wrap="wrap" gap={12}>
          <Flex align="center" gap={10}>
            <Typography.Text strong style={{ fontSize: 15 }}>
              {sprint.name}
            </Typography.Text>
            {sprint.isActive && (
              <Tag
                style={{
                  margin: 0,
                  border: 'none',
                  borderRadius: 6,
                  background: 'var(--tf-color-primary-soft)',
                  color: 'var(--tf-color-primary)',
                  fontWeight: 600,
                }}
              >
                Active
              </Tag>
            )}
          </Flex>
          <Flex align="center" gap={6}>
            <Clock size={14} style={{ color: 'var(--tf-color-text-secondary)' }} />
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {sprint.daysRemaining} days remaining
            </Typography.Text>
          </Flex>
        </Flex>

        <Progress
          percent={sprint.progressPercent}
          strokeColor="var(--tf-color-primary)"
          trailColor="var(--tf-color-bg-surface-hover)"
        />

        <Flex justify="space-between" wrap="wrap" gap={16}>
          {STATS.map((stat) => (
            <Flex key={stat.key} vertical gap={4}>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {stat.label}
              </Typography.Text>
              <Typography.Text strong style={{ fontSize: 18, color: stat.accent }}>
                {sprint[stat.key]}
              </Typography.Text>
            </Flex>
          ))}
        </Flex>
      </Flex>
    </DashboardCard>
  );
}
