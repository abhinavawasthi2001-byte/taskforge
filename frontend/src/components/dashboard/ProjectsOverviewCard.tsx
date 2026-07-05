'use client';

import { Flex, Typography } from 'antd';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { messageHelper } from '@/components/ui/messageHelper';
import type { ProjectStatusBreakdown } from '@/types/dashboard.types';
import { getAccentColorTokens } from '@/utils/accentColor.util';

interface ProjectsOverviewCardProps {
  breakdown: ProjectStatusBreakdown[];
  total: number;
}

export function ProjectsOverviewCard({ breakdown, total }: ProjectsOverviewCardProps) {
  return (
    <DashboardCard
      title="Projects Overview"
      extra={
        <Typography.Link
          onClick={() => messageHelper.info('The Projects page is coming in a later phase.')}
        >
          View all projects
        </Typography.Link>
      }
    >
      <Flex align="center" gap={24} wrap="wrap">
        <div style={{ position: 'relative', width: 160, height: 160, flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={breakdown}
                dataKey="count"
                nameKey="status"
                innerRadius="70%"
                outerRadius="100%"
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {breakdown.map((entry) => (
                  <Cell key={entry.status} fill={getAccentColorTokens(entry.accent).color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <Flex
            vertical
            align="center"
            justify="center"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <Typography.Title level={3} style={{ margin: 0 }}>
              {total}
            </Typography.Title>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Total
            </Typography.Text>
          </Flex>
        </div>

        <Flex vertical gap={12} style={{ flex: 1, minWidth: 140 }}>
          {breakdown.map((entry) => (
            <Flex key={entry.status} align="center" justify="space-between" gap={8}>
              <Flex align="center" gap={8}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: getAccentColorTokens(entry.accent).color,
                    display: 'inline-block',
                  }}
                />
                <Typography.Text style={{ fontSize: 13 }}>{entry.status}</Typography.Text>
              </Flex>
              <Typography.Text strong style={{ fontSize: 13 }}>
                {entry.count}
              </Typography.Text>
            </Flex>
          ))}
        </Flex>
      </Flex>
    </DashboardCard>
  );
}
