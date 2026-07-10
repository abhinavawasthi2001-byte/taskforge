'use client';

import { Flex, Skeleton, Typography } from 'antd';
import { CheckCircle2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes.constants';
import { authApi } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

type VerificationState = 'verifying' | 'success' | 'failed';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [state, setState] = useState<VerificationState>('verifying');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setState('failed');
      setErrorMessage('This verification link is missing its token.');
      return;
    }

    authApi
      .verifyEmail(token)
      .then(() => setState('success'))
      .catch((error) => {
        setState('failed');
        setErrorMessage(getErrorMessage(error));
      });
  }, [token]);

  if (state === 'verifying') {
    return (
      <AuthLayout title="Verifying your email" subtitle="This will just take a moment">
        <Flex vertical gap={10} style={{ padding: '24px 0' }}>
          <Skeleton.Button active block style={{ height: 40 }} />
          <Skeleton.Button active block style={{ height: 40, width: '70%' }} />
        </Flex>
      </AuthLayout>
    );
  }

  if (state === 'success') {
    return (
      <AuthLayout title="Email verified" subtitle="Your account is now active">
        <Flex vertical align="center" gap={16}>
          <CheckCircle2 size={48} style={{ color: 'var(--tf-color-success)' }} />
          <Typography.Text type="secondary" style={{ textAlign: 'center' }}>
            You can sign in now.
          </Typography.Text>
          <Link href={ROUTES.LOGIN}>
            <Button type="primary">Go to sign in</Button>
          </Link>
        </Flex>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Verification failed" subtitle="This link is invalid or has expired">
      <Flex vertical align="center" gap={16}>
        <XCircle size={48} style={{ color: 'var(--tf-color-danger)' }} />
        <Typography.Text type="secondary" style={{ textAlign: 'center' }}>
          {errorMessage}
        </Typography.Text>
        <Link href={ROUTES.LOGIN}>
          <Button type="primary">Back to sign in</Button>
        </Link>
      </Flex>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
