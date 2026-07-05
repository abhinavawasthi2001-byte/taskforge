'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Flex } from 'antd';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';

import { PasswordStrengthInput } from '@/components/auth/PasswordStrengthInput';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormItem } from '@/components/ui/FormItem';
import { messageHelper } from '@/components/ui/messageHelper';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { ROUTES } from '@/constants/routes.constants';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { changePasswordSchema, type ChangePasswordFormValues } from '@/validators/auth.schemas';

export function ChangePasswordForm() {
  const { logout } = useAuth();
  const router = useRouter();

  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onChange',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
      logoutOtherDevices: false,
    },
  });

  const newPasswordValue = watch('newPassword');

  const onSubmit = handleSubmit(async (values) => {
    try {
      await authApi.changePassword(values);
      messageHelper.success('Password changed. Sign in again with your new password.');
      reset();
      // The current session's password just changed — end it too, so the
      // user re-authenticates with the new credential everywhere.
      await logout();
      router.replace(ROUTES.LOGIN);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <Flex vertical gap={16}>
        <Controller
          control={control}
          name="currentPassword"
          render={({ field }) => (
            <FormItem label="Current password" error={errors.currentPassword?.message} required>
              <PasswordInput {...field} autoComplete="current-password" />
            </FormItem>
          )}
        />

        <Controller
          control={control}
          name="newPassword"
          render={({ field }) => (
            <FormItem label="New password" error={errors.newPassword?.message} required>
              <PasswordStrengthInput
                {...field}
                value={newPasswordValue}
                autoComplete="new-password"
              />
            </FormItem>
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem label="Confirm new password" error={errors.confirmPassword?.message} required>
              <PasswordInput {...field} autoComplete="new-password" />
            </FormItem>
          )}
        />

        <Controller
          control={control}
          name="logoutOtherDevices"
          render={({ field }) => (
            <FormItem>
              <Checkbox checked={field.value} onChange={(e) => field.onChange(e.target.checked)}>
                Log out other devices after changing password
              </Checkbox>
            </FormItem>
          )}
        />

        <Flex justify="flex-end">
          <Button type="primary" htmlType="submit" loading={isSubmitting}>
            Change password
          </Button>
        </Flex>
      </Flex>
    </form>
  );
}
