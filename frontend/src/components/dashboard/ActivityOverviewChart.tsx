'use client';

import { Typography } from 'antd';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import type { WeeklyActivityPoint } from '@/types/dashboard.types';

interface ActivityOverviewChartProps {
  data: WeeklyActivityPoint[];
}

export function ActivityOverviewChart({ data }: ActivityOverviewChartProps) {
  return (
    <DashboardCard
      title="Activity Overview"
      extra={
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          This Week
        </Typography.Text>
      }
    >
      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--tf-color-border)" />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: 'var(--tf-color-text-secondary)' }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: 'var(--tf-color-text-secondary)' }}
            />
            <Tooltip
              cursor={{ fill: 'var(--tf-color-bg-surface-hover)' }}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid var(--tf-color-border)',
                background: 'var(--tf-color-bg-surface)',
              }}
            />
            <Bar
              dataKey="count"
              fill="var(--tf-color-primary)"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  );
}
