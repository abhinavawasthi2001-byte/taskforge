'use client';

import type { CSSProperties, ReactNode } from 'react';

import { Card } from '@/components/ui/Card';

interface DashboardCardProps {
  title?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
  bodyStyle?: CSSProperties;
}

/**
 * Shared "premium" card shell for every dashboard section: 16px radius,
 * a subtle shadow, and a consistent header (title left, action right).
 * Section components only ever supply content — the visual language
 * (radius/shadow/spacing) is centralized here.
 */
export function DashboardCard({ title, extra, children, style, bodyStyle }: DashboardCardProps) {
  return (
    <Card
      title={title}
      extra={extra}
      style={{
        borderRadius: 'var(--tf-radius-card)',
        boxShadow: 'var(--tf-shadow-sm)',
        border: '1px solid var(--tf-color-border)',
        background: 'var(--tf-color-bg-surface)',
        height: '100%',
        ...style,
      }}
      styles={{
        header: {
          border: 'none',
          paddingInline: 'var(--tf-space-6)',
          paddingBlock: 'var(--tf-space-5) 0',
        },
        body: { padding: 'var(--tf-space-6)', ...bodyStyle },
      }}
    >
      {children}
    </Card>
  );
}
