'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Flex } from 'antd';
import { Controller, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { LANGUAGE_OPTIONS, TIMEZONE_OPTIONS } from '@/constants/localization.constants';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { updateProfileSchema, type UpdateProfileFormValues } from '@/validators/auth.schemas';

/** Editable profile fields — email is deliberately excluded (read-only). */
export function EditProfileForm() {
  const { user, setUser } = useAuth();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      username: user?.username ?? '',
      phone: user?.phone ?? '',
      jobTitle: user?.jobTitle ?? '',
      timezone: user?.timezone ?? 'UTC',
      language: user?.language ?? 'en',
      bio: user?.bio ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const updatedUser = await authApi.updateProfile(values);
      setUser(updatedUser);
      messageHelper.success('Profile updated');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  });

  if (!user) {
    return null;
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Flex vertical gap={16}>
        <Flex gap={12}>
          <div style={{ flex: 1 }}>
            <Controller
              control={control}
              name="firstName"
              render={({ field }) => (
                <FormItem label="First name" error={errors.firstName?.message} required>
                  <Input {...field} />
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
                  <Input {...field} />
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
              <Input {...field} />
            </FormItem>
          )}
        />

        <FormItem label="Email">
          <Input value={user.email} disabled />
        </FormItem>

        <Flex gap={12}>
          <div style={{ flex: 1 }}>
            <Controller
              control={control}
              name="phone"
              render={({ field }) => (
                <FormItem label="Phone" error={errors.phone?.message}>
                  <Input {...field} placeholder="+1 555 000 0000" />
                </FormItem>
              )}
            />
          </div>
          <div style={{ flex: 1 }}>
            <Controller
              control={control}
              name="jobTitle"
              render={({ field }) => (
                <FormItem label="Job title" error={errors.jobTitle?.message}>
                  <Input {...field} placeholder="Software Engineer" />
                </FormItem>
              )}
            />
          </div>
        </Flex>

        <Flex gap={12}>
          <div style={{ flex: 1 }}>
            <Controller
              control={control}
              name="timezone"
              render={({ field }) => (
                <FormItem label="Timezone" error={errors.timezone?.message}>
                  <Select {...field} options={TIMEZONE_OPTIONS} showSearch />
                </FormItem>
              )}
            />
          </div>
          <div style={{ flex: 1 }}>
            <Controller
              control={control}
              name="language"
              render={({ field }) => (
                <FormItem label="Language" error={errors.language?.message}>
                  <Select {...field} options={LANGUAGE_OPTIONS} />
                </FormItem>
              )}
            />
          </div>
        </Flex>

        <Controller
          control={control}
          name="bio"
          render={({ field }) => (
            <FormItem label="Bio" error={errors.bio?.message}>
              <TextArea
                {...field}
                rows={3}
                maxLength={500}
                showCount
                placeholder="Tell your team about yourself"
              />
            </FormItem>
          )}
        />

        <Flex justify="flex-end">
          <Button type="primary" htmlType="submit" loading={isSubmitting} disabled={!isDirty}>
            Save changes
          </Button>
        </Flex>
      </Flex>
    </form>
  );
}
