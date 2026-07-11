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
import type { Burndown } from '@/types/sprint.types';

function formatShortDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function BurndownChart({ burndown }: { burndown: Burndown }) {
  if (burndown.points.length === 0) {
    return (
      <DashboardCard title="Burndown">
        <EmptyState description="Burndown appears once the sprint has a start and end date" />
      </DashboardCard>
    );
  }

  const data = burndown.points.map((point) => ({
    date: formatShortDate(point.date),
    Ideal: point.idealRemaining,
    Actual: point.actualRemaining,
  }));

  return (
    <DashboardCard title="Burndown">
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
              type="monotone"
              dataKey="Ideal"
              stroke="var(--tf-color-text-tertiary)"
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="Actual"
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
