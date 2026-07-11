'use client';

import { Flex, Typography } from 'antd';
import { Database, FolderKanban, ListTodo, Users } from 'lucide-react';
import type { ReactNode } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import type { WorkspaceStatistics as WorkspaceStatisticsType } from '@/types/workspace.types';
import { getAccentColorTokens } from '@/utils/accentColor.util';

interface StatConfig {
  key: keyof WorkspaceStatisticsType;
  label: string;
  icon: ReactNode;
  accent: 'primary' | 'info' | 'success' | 'warning';
  format?: (value: number) => string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return '0 MB';
  }
  const megabytes = bytes / (1024 * 1024);
  return megabytes >= 1024 ? `${(megabytes / 1024).toFixed(1)} GB` : `${megabytes.toFixed(1)} MB`;
}

const STATS: StatConfig[] = [
  { key: 'membersCount', label: 'Members', icon: <Users size={18} />, accent: 'primary' },
  { key: 'projectsCount', label: 'Projects', icon: <FolderKanban size={18} />, accent: 'info' },
  { key: 'issuesCount', label: 'Issues', icon: <ListTodo size={18} />, accent: 'success' },
  {
    key: 'storageUsedBytes',
    label: 'Storage used',
    icon: <Database size={18} />,
    accent: 'warning',
    format: formatBytes,
  },
];

interface WorkspaceStatisticsProps {
  statistics: WorkspaceStatisticsType;
}

/** KPI-style grid for the Workspace Dashboard — members/projects/issues/storage. */
export function WorkspaceStatistics({ statistics }: WorkspaceStatisticsProps) {
  return (
    <Flex gap={16} wrap="wrap">
      {STATS.map((stat) => {
        const { color, soft } = getAccentColorTokens(stat.accent);
        const value = statistics[stat.key];

        return (
          <div key={stat.key} style={{ flex: '1 1 200px', minWidth: 200 }}>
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
                    {stat.format ? stat.format(value) : value}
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
