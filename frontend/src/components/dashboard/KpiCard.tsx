'use client';

import { Flex, Typography } from 'antd';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  List,
  Lock,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Sparkline } from '@/components/ui/Sparkline';
import type { KpiMetric } from '@/types/dashboard.types';
import { getAccentColorTokens } from '@/utils/accentColor.util';

const KPI_ICON: Record<KpiMetric['icon'], ReactNode> = {
  openIssues: <List size={20} />,
  inProgress: <RefreshCw size={20} />,
  done: <CheckCircle2 size={20} />,
  overdue: <TriangleAlert size={20} />,
  blocked: <Lock size={20} />,
};

interface KpiCardProps {
  metric: KpiMetric;
}

export function KpiCard({ metric }: KpiCardProps) {
  const { color, soft } = getAccentColorTokens(metric.accent);
  const TrendIcon = metric.trend.direction === 'up' ? ArrowUp : ArrowDown;

  return (
    <DashboardCard bodyStyle={{ padding: 'var(--tf-space-5)' }}>
      <Flex vertical gap={16}>
        <Flex align="center" gap={12}>
          <Flex
            align="center"
            justify="center"
            style={{
              width: 44,
              height: 44,
              borderRadius: 'var(--tf-radius-card)',
              background: soft,
              color,
              flexShrink: 0,
            }}
          >
            {KPI_ICON[metric.icon]}
          </Flex>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            {metric.label}
          </Typography.Text>
        </Flex>

        <Flex align="center" justify="space-between" gap={12}>
          <Flex vertical gap={4}>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {metric.value}
            </Typography.Title>
            <Flex align="center" gap={4} style={{ color }}>
              <TrendIcon size={12} />
              <Typography.Text style={{ fontSize: 12, color, fontWeight: 600 }}>
                {metric.trend.percent}%
              </Typography.Text>
            </Flex>
          </Flex>
          <div style={{ width: 72 }}>
            <Sparkline data={metric.sparkline} color={color} />
          </div>
        </Flex>
      </Flex>
    </DashboardCard>
  );
}
