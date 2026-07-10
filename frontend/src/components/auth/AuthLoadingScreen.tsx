'use client';

import { Flex, Typography } from 'antd';
import { useEffect, useState } from 'react';

import { BrandMark } from '@/components/ui/BrandMark';
import { Progress } from '@/components/ui/Progress';
import { env } from '@/constants/env.constants';

interface AuthLoadingScreenProps {
  description?: string;
}

/**
 * Full-page loading state shown by `ProtectedRoute`/`PublicRoute` while the
 * boot-time session check is in flight. Branded (logo + name) instead of a
 * bare spinner on a blank page, so it reads as "the app is starting up"
 * rather than looking broken. The percentage is simulated (the actual
 * `/auth/refresh` check has no real progress to report) — it eases toward
 * 90% and never completes on its own; the screen simply unmounts once the
 * check resolves, rather than snapping to a dishonest 100%.
 */
export function AuthLoadingScreen({
  description = 'Checking your session…',
}: AuthLoadingScreenProps) {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPercent((prev) => (prev >= 90 ? prev : prev + (90 - prev) / 8 + 1));
    }, 150);
    return () => clearInterval(interval);
  }, []);

  return (
    <Flex vertical align="center" justify="center" gap={20} style={{ minHeight: '100vh' }}>
      <Flex align="center" gap={10}>
        <BrandMark size={36} />
        <Typography.Title level={3} style={{ margin: 0 }}>
          {env.appName}
        </Typography.Title>
      </Flex>
      <Progress
        percent={Math.round(percent)}
        style={{ width: 220 }}
        strokeLinecap="round"
        size="small"
      />
      <Typography.Text type="secondary">{description}</Typography.Text>
    </Flex>
  );
}
