'use client';

import { Flex, Typography } from 'antd';

import { BrandMark } from '@/components/ui/BrandMark';
import { Spinner } from '@/components/ui/Spinner';
import { env } from '@/constants/env.constants';

interface AuthLoadingScreenProps {
  description?: string;
}

/**
 * Full-page loading state shown by `ProtectedRoute`/`PublicRoute` while the
 * boot-time session check is in flight. Branded (logo + name) instead of a
 * bare spinner on a blank page, so it reads as "the app is starting up"
 * rather than looking broken.
 */
export function AuthLoadingScreen({
  description = 'Checking your session…',
}: AuthLoadingScreenProps) {
  return (
    <Flex vertical align="center" justify="center" gap={20} style={{ minHeight: '100vh' }}>
      <Flex align="center" gap={10}>
        <BrandMark size={36} />
        <Typography.Title level={3} style={{ margin: 0 }}>
          {env.appName}
        </Typography.Title>
      </Flex>
      <Spinner size="large" />
      <Typography.Text type="secondary">{description}</Typography.Text>
    </Flex>
  );
}
