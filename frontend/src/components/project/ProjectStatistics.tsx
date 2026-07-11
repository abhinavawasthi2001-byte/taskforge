'use client';

import { Flex, Typography } from 'antd';
import { CheckCircle2, ListTodo, TriangleAlert, Users } from 'lucide-react';
import type { ReactNode } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import type { ProjectStatistics as ProjectStatisticsType } from '@/types/project.types';
import { getAccentColorTokens } from '@/utils/accentColor.util';

interface StatConfig {
  key: keyof ProjectStatisticsType;
  label: string;
  icon: ReactNode;
  accent: 'primary' | 'info' | 'success' | 'danger';
}

const STATS: StatConfig[] = [
  { key: 'membersCount', label: 'Members', icon: <Users size={18} />, accent: 'primary' },
  { key: 'totalIssues', label: 'Total Issues', icon: <ListTodo size={18} />, accent: 'info' },
  {
    key: 'completedIssues',
    label: 'Completed',
    icon: <CheckCircle2 size={18} />,
    accent: 'success',
  },
  { key: 'overdueIssues', label: 'Overdue', icon: <TriangleAlert size={18} />, accent: 'danger' },
];

interface ProjectStatisticsProps {
  statistics: ProjectStatisticsType;
}

/** KPI-style grid for the Project Dashboard — members/issues counts (issue metrics are placeholders until Phase 5). */
export function ProjectStatistics({ statistics }: ProjectStatisticsProps) {
  return (
    <Flex gap={16} wrap="wrap">
      {STATS.map((stat) => {
        const { color, soft } = getAccentColorTokens(stat.accent);
        const value = statistics[stat.key];

        return (
          <div key={stat.key} style={{ flex: '1 1 180px', minWidth: 180 }}>
            <DashboardCard bodyStyle={{ padding: 'var(--tf-space-5)' }}>
              <Flex align="center" gap={12}>
                <Flex
                  align="center"
                  justify="center"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 'var(--tf-radius-card)',
                    background: soft,
                    color,
                    flexShrink: 0,
                  }}
                >
                  {stat.icon}
                </Flex>
                <Flex vertical gap={0}>
                  <Typography.Title level={4} style={{ margin: 0 }}>
                    {value}
                  </Typography.Title>
                  <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
                    {stat.label}
                  </Typography.Text>
                </Flex>
              </Flex>
            </DashboardCard>
          </div>
        );
      })}
    </Flex>
  );
}
