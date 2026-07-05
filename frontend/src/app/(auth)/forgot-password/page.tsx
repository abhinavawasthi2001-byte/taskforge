'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Flex, Typography } from 'antd';
import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { AuthLayout } from '@/components/auth/AuthLayout';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { ROUTES } from '@/constants/routes.constants';
import { authApi } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/validators/auth.schemas';

export default function ForgotPasswordPage() {
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.forgotPassword(values.email);
      setSent(true);
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  });

  if (sent) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle="If an account exists, a reset link is on its way"
      >
        <Flex vertical align="center" gap={16}>
          <MailCheck size={48} style={{ color: 'var(--tf-color-success)' }} />
          <Typography.Text type="secondary" style={{ textAlign: 'center' }}>
            The link expires in 60 minutes. Check your spam folder if you don&apos;t see it.
          </Typography.Text>
          <Link href={ROUTES.LOGIN}>
            <Button type="primary">Back to sign in</Button>
          </Link>
        </Flex>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a reset link"
      footer={
        <Typography.Text type="secondary">
          Remembered it? <Link href={ROUTES.LOGIN}>Sign in</Link>
        </Typography.Text>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <Flex vertical gap={16}>
          {formError && (
            <Alert type="error" showIcon message={formError} style={{ marginBottom: 12 }} />
          )}

          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <FormItem label="Email" error={errors.email?.message} required>
                <Input {...field} type="email" autoComplete="email" placeholder="you@company.com" />
              </FormItem>
            )}
          />

          <Button type="primary" htmlType="submit" block loading={isSubmitting}>
            Send reset link
          </Button>
        </Flex>
      </form>
    </AuthLayout>
  );
}
