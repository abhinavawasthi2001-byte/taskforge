'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Flex } from 'antd';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { workspaceApi } from '@/services/workspace.service';
import {
  WORKSPACE_INDUSTRIES,
  WORKSPACE_SIZES,
  WORKSPACE_VISIBILITIES,
} from '@/types/workspace.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import {
  createWorkspaceSchema,
  type CreateWorkspaceFormValues,
} from '@/validators/workspace.schemas';

const INDUSTRY_OPTIONS = WORKSPACE_INDUSTRIES.map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

const SIZE_OPTIONS = WORKSPACE_SIZES.map((value) => ({ value, label: `${value} people` }));

const VISIBILITY_OPTIONS = WORKSPACE_VISIBILITIES.map((value) => ({
  value,
  label: value === 'public' ? 'Public — anyone can find it' : 'Private — invite only',
}));

export default function CreateWorkspacePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { switchWorkspace } = useWorkspaceContext();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateWorkspaceFormValues>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      country: '',
      industry: 'software',
      size: '1-10',
      website: '',
      colorTheme: '',
      visibility: 'private',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const workspace = await workspaceApi.create({ ...values, slug: values.slug || undefined });
      // The sidebar switcher's workspace list is cached under this key (see
      // WorkspaceProvider) — without invalidating it here, the new workspace
      // wouldn't show up in the switcher until the next full page load.
      await queryClient.invalidateQueries({ queryKey: ['workspaces', 'switcher'] });
      switchWorkspace(workspace.id);
      messageHelper.success('Workspace created');
      router.push(ROUTES.workspaceDashboard(workspace.id));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  });

  return (
    <div>
      <PageHeader
        title="Create workspace"
        subtitle="Set up a new space for your team's projects and issues"
        onBack={() => router.back()}
      />

      <DashboardCard>
        <form onSubmit={onSubmit} noValidate>
          <Flex vertical gap={16}>
            <Flex gap={16}>
              <div style={{ flex: 2 }}>
                <Controller
                  control={control}
                  name="name"
                  render={({ field }) => (
                    <FormItem label="Workspace name" error={errors.name?.message} required>
                      <Input {...field} placeholder="Acme Inc." autoFocus />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem label="Slug (optional)" error={errors.slug?.message}>
                      <Input {...field} placeholder="acme-inc" />
                    </FormItem>
                  )}
                />
              </div>
            </Flex>

            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <FormItem label="Description" error={errors.description?.message}>
                  <TextArea {...field} rows={3} placeholder="What's this workspace for?" />
                </FormItem>
              )}
            />

            <Flex gap={16}>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="industry"
                  render={({ field }) => (
                    <FormItem label="Industry" error={errors.industry?.message}>
                      <Select {...field} options={INDUSTRY_OPTIONS} />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="size"
                  render={({ field }) => (
                    <FormItem label="Team size" error={errors.size?.message}>
                      <Select {...field} options={SIZE_OPTIONS} />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="visibility"
                  render={({ field }) => (
                    <FormItem label="Visibility" error={errors.visibility?.message}>
                      <Select {...field} options={VISIBILITY_OPTIONS} />
                    </FormItem>
                  )}
                />
              </div>
            </Flex>

            <Flex gap={16}>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="country"
                  render={({ field }) => (
                    <FormItem label="Country" error={errors.country?.message}>
                      <Input {...field} placeholder="United States" />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="website"
                  render={({ field }) => (
                    <FormItem label="Website" error={errors.website?.message}>
                      <Input {...field} placeholder="https://acme.com" />
                    </FormItem>
                  )}
                />
              </div>
            </Flex>

            <Button
              type="primary"
              htmlType="submit"
              loading={isSubmitting}
              style={{ width: 'fit-content' }}
            >
              Create workspace
            </Button>
          </Flex>
        </form>
      </DashboardCard>
    </div>
  );
}
