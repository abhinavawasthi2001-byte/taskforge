'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Flex, Typography } from 'antd';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { AuthLayout } from '@/components/auth/AuthLayout';
import { PasswordStrengthInput } from '@/components/auth/PasswordStrengthInput';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { ROUTES } from '@/constants/routes.constants';
import { authApi } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { resetPasswordSchema, type ResetPasswordFormValues } from '@/validators/auth.schemas';

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [formError, setFormError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onChange',
    defaultValues: { password: '', confirmPassword: '' },
  });

  const passwordValue = watch('password');

  const onSubmit = handleSubmit(async (values) => {
    if (!token) return;
    setFormError(null);
    try {
      await authApi.resetPassword(token, values.password, values.confirmPassword);
      setIsDone(true);
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  });

  if (!token) {
    return (
      <AuthLayout title="Invalid reset link" subtitle="This link is missing its token">
        <Flex vertical align="center" gap={16}>
          <ShieldAlert size={48} style={{ color: 'var(--tf-color-danger)' }} />
          <Typography.Text type="secondary" style={{ textAlign: 'center' }}>
            Request a new password reset link and try again.
          </Typography.Text>
          <Link href={ROUTES.FORGOT_PASSWORD}>
            <Button type="primary">Request new link</Button>
          </Link>
        </Flex>
      </AuthLayout>
    );
  }

  if (isDone) {
    return (
      <AuthLayout title="Password reset" subtitle="You're all set">
        <Flex vertical align="center" gap={16}>
          <CheckCircle2 size={48} style={{ color: 'var(--tf-color-success)' }} />
          <Typography.Text type="secondary" style={{ textAlign: 'center' }}>
            All your other sessions have been signed out for security. Sign in with your new
            password.
          </Typography.Text>
          <Button type="primary" onClick={() => router.replace(ROUTES.LOGIN)}>
            Go to sign in
          </Button>
        </Flex>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong, unique password">
      <form onSubmit={onSubmit} noValidate>
        <Flex vertical gap={16}>
          {formError && (
            <Alert
              type="error"
              showIcon
              message={formError}
              style={{ marginBottom: 12 }}
              action={
                formError.toLowerCase().includes('expired') ||
                formError.toLowerCase().includes('invalid') ? (
                  <Link href={ROUTES.FORGOT_PASSWORD}>
                    <Button size="small">Request new link</Button>
                  </Link>
                ) : undefined
              }
            />
          )}

          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <FormItem label="New password" error={errors.password?.message} required>
                <PasswordStrengthInput
                  {...field}
                  value={passwordValue}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                />
              </FormItem>
            )}
          />

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem label="Confirm password" error={errors.confirmPassword?.message} required>
                <PasswordInput
                  {...field}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                />
              </FormItem>
            )}
          />

          <Button type="primary" htmlType="submit" block loading={isSubmitting}>
            Reset password
          </Button>
        </Flex>
      </form>
    </AuthLayout>
  );
}
