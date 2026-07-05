'use client';

import { Flex, Typography } from 'antd';
import type { ReactNode } from 'react';

import { BrandMark } from '@/components/ui/BrandMark';
import { env } from '@/constants/env.constants';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Rendered under the card — typically "Don't have an account? …" links. */
  footer?: ReactNode;
}

/**
 * Shared shell for every public auth page: brand mark, centered card on
 * the page background, title/subtitle, and a footer slot for cross-links.
 */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <Flex
      vertical
      align="center"
      justify="center"
      gap={24}
      style={{ minHeight: '100vh', padding: 'var(--tf-space-6)' }}
    >
      <Flex align="center" gap={10}>
        <BrandMark size={36} />
        <Typography.Title level={3} style={{ margin: 0 }}>
          {env.appName}
        </Typography.Title>
      </Flex>

      <div
        style={{
          width: '100%',
          maxWidth: 440,
          background: 'var(--tf-color-bg-surface)',
          border: '1px solid var(--tf-color-border)',
          borderRadius: 'var(--tf-radius-card)',
          boxShadow: 'var(--tf-shadow-md)',
          padding: 'var(--tf-space-8)',
        }}
      >
        <Flex vertical gap={4} style={{ marginBottom: 'var(--tf-space-6)' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {title}
          </Typography.Title>
          {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
        </Flex>
        {children}
      </div>

      {footer && <div>{footer}</div>}
    </Flex>
  );
}
