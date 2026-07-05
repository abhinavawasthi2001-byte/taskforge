'use client';

import { Flex, Typography, type BreadcrumbProps } from 'antd';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

import { Breadcrumb } from '@/components/ui/Breadcrumb';
import { Button } from '@/components/ui/Button';

export interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  breadcrumb?: BreadcrumbProps;
  extra?: ReactNode;
  onBack?: () => void;
}

/**
 * Composed replacement for antd's `PageHeader` (removed from core in favor
 * of `@ant-design/pro-components`, which this project doesn't depend on).
 * Built from Breadcrumb/Typography/Button so page headers stay consistent
 * without pulling in the Pro Components suite.
 */
export function PageHeader({ title, subtitle, breadcrumb, extra, onBack }: PageHeaderProps) {
  return (
    <Flex vertical gap={4} style={{ marginBottom: 24 }}>
      {breadcrumb && <Breadcrumb {...breadcrumb} />}
      <Flex align="center" justify="space-between" wrap="wrap" gap={12}>
        <Flex align="center" gap={12}>
          {onBack && (
            <Button
              type="text"
              icon={<ArrowLeft size={16} />}
              onClick={onBack}
              aria-label="Go back"
            />
          )}
          <Flex vertical gap={0}>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {title}
            </Typography.Title>
            {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
          </Flex>
        </Flex>
        {extra && <Flex gap={8}>{extra}</Flex>}
      </Flex>
    </Flex>
  );
}
