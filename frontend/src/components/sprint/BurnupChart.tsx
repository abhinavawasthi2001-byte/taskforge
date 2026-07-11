'use client';

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Burnup } from '@/types/sprint.types';

function formatShortDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** The complement of Burndown — completed points climbing toward committed scope, plus a scope line that rises whenever an issue is added mid-sprint. */
export function BurnupChart({ burnup }: { burnup: Burnup }) {
  if (burnup.points.length === 0) {
    return (
      <DashboardCard title="Burnup">
        <EmptyState description="Burnup appears once the sprint has a start and end date" />
      </DashboardCard>
    );
  }

  const data = burnup.points.map((point) => ({
    date: formatShortDate(point.date),
    Scope: point.scopePoints,
    Ideal: point.idealCompletedPoints,
    Completed: point.completedPoints,
  }));

  return (
    <DashboardCard title="Burnup">
      <div style={{ width: '100%', height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--tf-color-border)" />
            <XAxis
              dataKey="date"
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
              contentStyle={{
                borderRadius: 8,
                border: '1px solid var(--tf-color-border)',
                background: 'var(--tf-color-bg-surface)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line
              type="stepAfter"
              dataKey="Scope"
              stroke="var(--tf-color-text-tertiary)"
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="Ideal"
              stroke="var(--tf-color-warning)"
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="Completed"
              stroke="var(--tf-color-primary)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  );
}
