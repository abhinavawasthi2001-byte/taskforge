'use client';

import { Flex, Typography } from 'antd';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes.constants';
import { useAuth } from '@/contexts/AuthContext';

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Flex vertical align="center" justify="center" gap={12} style={{ minHeight: '100vh' }}>
      <Typography.Title style={{ margin: 0 }}>TaskForge</Typography.Title>
      <Typography.Text type="secondary">Enterprise issue tracking platform.</Typography.Text>
      <Button
        type="primary"
        loading={isLoading}
        onClick={() => router.push(isAuthenticated ? ROUTES.DASHBOARD : ROUTES.LOGIN)}
      >
        {isAuthenticated ? 'Go to Dashboard' : 'Sign in'}
      </Button>
    </Flex>
  );
}
