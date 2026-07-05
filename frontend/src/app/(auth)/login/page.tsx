'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Flex, Typography } from 'antd';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { AuthLayout } from '@/components/auth/AuthLayout';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { ROUTES } from '@/constants/routes.constants';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { loginSchema, type LoginFormValues } from '@/validators/auth.schemas';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);
  const [resendEmail, setResendEmail] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', rememberMe: false },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setShowResend(false);

    try {
      await login(values);
      const next = searchParams.get('next');
      router.replace(next && next.startsWith('/') ? next : ROUTES.DASHBOARD);
    } catch (error) {
      const message = getErrorMessage(error);
      setFormError(message);

      // Unverified accounts get a one-click resend affordance.
      if (message.toLowerCase().includes('verify')) {
        setShowResend(true);
        setResendEmail(values.identifier.includes('@') ? values.identifier : '');
      }
    }
  });

  const handleResend = async () => {
    if (!resendEmail) {
      messageHelper.error('Enter the email you registered with');
      return;
    }
    try {
      const message = await authApi.resendVerification(resendEmail);
      messageHelper.success(message);
      setShowResend(false);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your workspace"
      footer={
        <Typography.Text type="secondary">
          Don&apos;t have an account? <Link href={ROUTES.REGISTER}>Create one</Link>
        </Typography.Text>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <Flex vertical gap={16}>
          {formError && (
            <Alert
              type="error"
              showIcon
              message={formError}
              style={{ marginBottom: 12 }}
              action={
                showResend ? (
                  <Button size="small" onClick={handleResend}>
                    Resend email
                  </Button>
                ) : undefined
              }
            />
          )}

          <Controller
            control={control}
            name="identifier"
            render={({ field }) => (
              <FormItem label="Email or username" error={errors.identifier?.message} required>
                <Input {...field} autoComplete="username" placeholder="you@company.com" />
              </FormItem>
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <FormItem label="Password" error={errors.password?.message} required>
                <PasswordInput
                  {...field}
                  autoComplete="current-password"
                  placeholder="Your password"
                />
              </FormItem>
            )}
          />

          <Flex align="center" justify="space-between" style={{ marginBottom: 16 }}>
            <Controller
              control={control}
              name="rememberMe"
              render={({ field }) => (
                <Checkbox checked={field.value} onChange={(e) => field.onChange(e.target.checked)}>
                  Remember me
                </Checkbox>
              )}
            />
            <Link href={ROUTES.FORGOT_PASSWORD}>Forgot password?</Link>
          </Flex>

          <Button type="primary" htmlType="submit" block loading={isSubmitting}>
            Sign in
          </Button>
        </Flex>
      </form>
    </AuthLayout>
  );
}
