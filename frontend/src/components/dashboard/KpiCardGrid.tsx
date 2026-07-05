'use client';

import { KpiCard } from '@/components/dashboard/KpiCard';
import type { KpiMetric } from '@/types/dashboard.types';

interface KpiCardGridProps {
  metrics: KpiMetric[];
}

export function KpiCardGrid({ metrics }: KpiCardGridProps) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 'var(--tf-space-5)',
      }}
    >
      {metrics.map((metric) => (
        <KpiCard key={metric.id} metric={metric} />
      ))}
    </div>
  );
}
