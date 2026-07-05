'use client';

import { Line, LineChart, ResponsiveContainer } from 'recharts';

export interface SparklineProps {
  data: number[];
  color: string;
  height?: number;
}

/**
 * Minimal trend squiggle — no axes, grid, or tooltip. Used inside KPI
 * cards to hint at direction without the weight of a full chart.
 */
export function Sparkline({ data, color, height = 32 }: SparklineProps) {
  const chartData = data.map((value, index) => ({ index, value }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
