'use client';

import { Flex, Typography } from 'antd';
import { ShieldX } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes.constants';

/**
 * Shown when an authenticated user hits a route/action their role
 * doesn't permit. Deliberately unguarded by ProtectedRoute/PublicRoute —
 * it must render regardless of auth state.
 */
export default function UnauthorizedPage() {
  return (
    <Flex
      vertical
      align="center"
      justify="center"
      gap={16}
      style={{ minHeight: '100vh', padding: 'var(--tf-space-6)' }}
    >
      <ShieldX size={56} style={{ color: 'var(--tf-color-danger)' }} />
      <Typography.Title level={3} style={{ margin: 0 }}>
        Access denied
      </Typography.Title>
      <Typography.Text type="secondary" style={{ textAlign: 'center', maxWidth: 420 }}>
        You don&apos;t have permission to view this page. If you believe this is a mistake, contact
        your workspace admin.
      </Typography.Text>
      <Link href={ROUTES.DASHBOARD}>
        <Button type="primary">Back to dashboard</Button>
      </Link>
    </Flex>
  );
}
