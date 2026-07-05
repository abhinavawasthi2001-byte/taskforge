'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Flex, Typography } from 'antd';
import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { AuthLayout } from '@/components/auth/AuthLayout';
import { PasswordStrengthInput } from '@/components/auth/PasswordStrengthInput';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { ROUTES } from '@/constants/routes.constants';
import { authApi } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { registerSchema, type RegisterFormValues } from '@/validators/auth.schemas';

export default function RegisterPage() {
  const [formError, setFormError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onChange',
    defaultValues: {
      firstName: '',
      lastName: '',
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const passwordValue = watch('password');

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await authApi.register(values);
      setRegisteredEmail(user.email);
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  });

  const handleResend = async () => {
    if (!registeredEmail) return;
    try {
      messageHelper.success(await authApi.resendVerification(registeredEmail));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  if (registeredEmail) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle={`We sent a verification link to ${registeredEmail}`}
      >
        <Flex vertical align="center" gap={16}>
          <MailCheck size={48} style={{ color: 'var(--tf-color-success)' }} />
          <Typography.Text type="secondary" style={{ textAlign: 'center' }}>
            Click the link in the email to activate your account. The link expires in 24 hours.
          </Typography.Text>
          <Flex gap={8}>
            <Button onClick={handleResend}>Resend email</Button>
            <Link href={ROUTES.LOGIN}>
              <Button type="primary">Go to sign in</Button>
            </Link>
          </Flex>
        </Flex>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start tracking issues in minutes"
      footer={
        <Typography.Text type="secondary">
          Already have an account? <Link href={ROUTES.LOGIN}>Sign in</Link>
        </Typography.Text>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <Flex vertical gap={16}>
          {formError && (
            <Alert type="error" showIcon message={formError} style={{ marginBottom: 12 }} />
          )}

          <Flex gap={12}>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="firstName"
                render={({ field }) => (
                  <FormItem label="First name" error={errors.firstName?.message} required>
                    <Input {...field} autoComplete="given-name" placeholder="Jane" />
                  </FormItem>
                )}
              />
            </div>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="lastName"
                render={({ field }) => (
                  <FormItem label="Last name" error={errors.lastName?.message} required>
                    <Input {...field} autoComplete="family-name" placeholder="Doe" />
                  </FormItem>
                )}
              />
            </div>
          </Flex>

          <Controller
            control={control}
            name="username"
            render={({ field }) => (
              <FormItem label="Username" error={errors.username?.message} required>
                <Input {...field} autoComplete="username" placeholder="janedoe" />
              </FormItem>
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <FormItem label="Email" error={errors.email?.message} required>
                <Input {...field} type="email" autoComplete="email" placeholder="you@company.com" />
              </FormItem>
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <FormItem label="Password" error={errors.password?.message} required>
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

          <Controller
            control={control}
            name="acceptTerms"
            render={({ field }) => (
              <FormItem error={errors.acceptTerms?.message}>
                <Checkbox checked={field.value} onChange={(e) => field.onChange(e.target.checked)}>
                  I accept the <a href="#terms">Terms of Service</a> and{' '}
                  <a href="#privacy">Privacy Policy</a>
                </Checkbox>
              </FormItem>
            )}
          />

          <Button type="primary" htmlType="submit" block loading={isSubmitting}>
            Create account
          </Button>
        </Flex>
      </form>
    </AuthLayout>
  );
}
