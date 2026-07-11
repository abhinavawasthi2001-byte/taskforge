'use client';

import { Flex, Typography } from 'antd';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { EmptyState } from '@/components/ui/EmptyState';
import type { SprintVelocity } from '@/types/sprint.types';

/** Team/sprint velocity trend — committed vs completed per completed sprint, plus a simple average/forecast (last 3 sprints), never a fitted model. */
export function VelocityChart({ velocity }: { velocity: SprintVelocity }) {
  if (velocity.history.length === 0) {
    return (
      <DashboardCard title="Velocity">
        <EmptyState description="Velocity appears once this board has completed a sprint" />
      </DashboardCard>
    );
  }

  const data = [...velocity.history]
    .reverse()
    .map((entry) => ({
      name: entry.sprintName,
      Committed: entry.committedPoints,
      Completed: entry.completedPoints,
    }));

  return (
    <DashboardCard
      title="Velocity"
      extra={
        <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
          Avg {velocity.averageVelocity} · Forecast {velocity.forecastVelocity}
        </Typography.Text>
      }
    >
      <div style={{ width: '100%', height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--tf-color-border)" />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: 'var(--tf-color-text-secondary)' }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: 'var(--tf-color-text-secondary)' }}
            />
            <Tooltip
              cursor={{ fill: 'var(--tf-color-bg-surface-hover)' }}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid var(--tf-color-border)',
                background: 'var(--tf-color-bg-surface)',
              }}
            />
            <Bar dataKey="Committed" fill="var(--tf-color-text-tertiary)" radius={[6, 6, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            <Bar dataKey="Completed" fill="var(--tf-color-primary)" radius={[6, 6, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {velocity.currentSprint && (
        <Flex justify="space-between" style={{ marginTop: 12 }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Current sprint: {velocity.currentSprint.completedPointsSoFar}/
            {velocity.currentSprint.committedPoints} pts so far
          </Typography.Text>
        </Flex>
      )}
    </DashboardCard>
  );
}
