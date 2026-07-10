'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Flex, Typography } from 'antd';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';
import { TextArea } from '@/components/ui/TextArea';
import { ActivityTimeline } from '@/components/workspace/ActivityTimeline';
import { ConfirmationModal } from '@/components/workspace/ConfirmationModal';
import { WorkspaceCoverUpload } from '@/components/workspace/WorkspaceCoverUpload';
import { WorkspaceLogoUpload } from '@/components/workspace/WorkspaceLogoUpload';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspace } from '@/hooks/useWorkspace';
import { useWorkspaceActivity } from '@/hooks/useWorkspaceActivity';
import { workspaceApi } from '@/services/workspace.service';
import {
  WORKSPACE_INDUSTRIES,
  WORKSPACE_SIZES,
  WORKSPACE_VISIBILITIES,
  type CursorPage,
  type Workspace,
} from '@/types/workspace.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import {
  updateWorkspaceSchema,
  type UpdateWorkspaceFormValues,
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

function GeneralTab({
  workspace,
  onUpdated,
}: {
  workspace: Workspace;
  onUpdated: (w: Workspace) => void;
}) {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateWorkspaceFormValues>({
    resolver: zodResolver(updateWorkspaceSchema),
    defaultValues: {
      name: workspace.name,
      slug: workspace.slug,
      description: workspace.description,
      timezone: workspace.timezone,
      country: workspace.country,
      industry: workspace.industry,
      size: workspace.size,
      website: workspace.website,
      colorTheme: workspace.colorTheme,
      visibility: workspace.visibility,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const updated = await workspaceApi.update(workspace.id, values);
      onUpdated(updated);
      messageHelper.success('Workspace updated');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  });

  return (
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
                    <Input {...field} />
                  </FormItem>
                )}
              />
            </div>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="slug"
                render={({ field }) => (
                  <FormItem label="Slug" error={errors.slug?.message} required>
                    <Input {...field} />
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
                <TextArea {...field} rows={3} />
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
                    <Input {...field} />
                  </FormItem>
                )}
              />
            </div>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="timezone"
                render={({ field }) => (
                  <FormItem label="Timezone" error={errors.timezone?.message}>
                    <Input {...field} />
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
                    <Input {...field} />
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
            Save changes
          </Button>
        </Flex>
      </form>
    </DashboardCard>
  );
}

function AppearanceTab({
  workspace,
  onUpdated,
}: {
  workspace: Workspace;
  onUpdated: (w: Workspace) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <DashboardCard title="Logo">
        <WorkspaceLogoUpload workspace={workspace} onUpdated={onUpdated} />
      </DashboardCard>
      <DashboardCard title="Cover image">
        <WorkspaceCoverUpload workspace={workspace} onUpdated={onUpdated} />
      </DashboardCard>
    </div>
  );
}

function PlaceholderTab({ title, description }: { title: string; description: string }) {
  return (
    <DashboardCard title={title}>
      <Typography.Text type="secondary">{description}</Typography.Text>
    </DashboardCard>
  );
}

function AuditLogTab({ workspaceId }: { workspaceId: string }) {
  const { data: activity, isLoading } = useWorkspaceActivity(workspaceId, 50);

  return (
    <DashboardCard title="Audit log" bodyStyle={{ maxHeight: 480, overflowY: 'auto' }}>
      {isLoading ? (
        <ListRowsSkeleton rows={5} avatarSize={32} lines={1} />
      ) : (
        <ActivityTimeline activity={activity ?? []} />
      )}
    </DashboardCard>
  );
}

function DangerZoneTab({
  workspace,
  onUpdated,
}: {
  workspace: Workspace;
  onUpdated: (w: Workspace) => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isArchiving, setIsArchiving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleArchiveToggle = async () => {
    setIsArchiving(true);
    try {
      const updated = workspace.isArchived
        ? await workspaceApi.restore(workspace.id)
        : await workspaceApi.archive(workspace.id);
      onUpdated(updated);
      // Archiving/restoring moves this workspace in or out of the switcher's
      // active-only list — see workspaces/new/page.tsx for why this is needed.
      await queryClient.invalidateQueries({ queryKey: ['workspaces', 'switcher'] });
      messageHelper.success(workspace.isArchived ? 'Workspace restored' : 'Workspace archived');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsArchiving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await workspaceApi.remove(workspace.id);
      await queryClient.invalidateQueries({ queryKey: ['workspaces', 'switcher'] });
      messageHelper.success('Workspace deleted');
      router.push(ROUTES.WORKSPACES);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
      setIsDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <DashboardCard title={workspace.isArchived ? 'Restore workspace' : 'Archive workspace'}>
        <Typography.Paragraph type="secondary">
          {workspace.isArchived
            ? 'Restoring makes this workspace active again for every member.'
            : 'Archiving hides this workspace from active lists without deleting any data. You can restore it anytime.'}
        </Typography.Paragraph>
        <Button loading={isArchiving} onClick={handleArchiveToggle}>
          {workspace.isArchived ? 'Restore workspace' : 'Archive workspace'}
        </Button>
      </DashboardCard>

      <DashboardCard title="Transfer ownership">
        <Typography.Paragraph type="secondary">
          Ownership transfer is done from the Members page — pick a member and choose &quot;Make
          owner.&quot;
        </Typography.Paragraph>
        <Link href={ROUTES.workspaceMembers(workspace.id)}>
          <Button icon={<ArrowRight size={14} />}>Go to Members</Button>
        </Link>
      </DashboardCard>

      <DashboardCard title="Delete workspace" style={{ borderColor: 'var(--tf-color-danger)' }}>
        <Typography.Paragraph type="secondary">
          This permanently deletes the workspace and every member&apos;s access. Invitation and
          activity history are kept for audit purposes but the workspace itself cannot be recovered.
        </Typography.Paragraph>
        <Button danger onClick={() => setDeleteOpen(true)}>
          Delete workspace
        </Button>
      </DashboardCard>

      <ConfirmationModal
        open={deleteOpen}
        title="Delete this workspace?"
        description="This cannot be undone. All members will immediately lose access."
        confirmText={workspace.slug}
        confirmLabel="Delete workspace"
        loading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}

export default function WorkspaceSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data: workspace, isLoading } = useWorkspace(id);

  if (isLoading || !workspace) {
    return <Loader fullScreen description="Loading settings…" />;
  }

  const handleUpdated = (updated: Workspace) => {
    queryClient.setQueryData(['workspace', id], updated);
    // The sidebar switcher reads from this cached list (see
    // WorkspaceProvider) — patch it in place so a name/logo/cover edit
    // shows up immediately instead of only after a full page reload.
    queryClient.setQueryData(
      ['workspaces', 'switcher'],
      (page: CursorPage<Workspace> | undefined) =>
        page
          ? { ...page, items: page.items.map((item) => (item.id === updated.id ? updated : item)) }
          : page,
    );
  };

  const canManage = workspace.myPermissions.includes('workspace:manage');
  const isOwner = workspace.myRole === 'owner';

  return (
    <div>
      <PageHeader title="Workspace settings" subtitle={workspace.name} />

      <Tabs
        defaultActiveKey="general"
        items={[
          {
            key: 'general',
            label: 'General',
            children: canManage ? (
              <GeneralTab workspace={workspace} onUpdated={handleUpdated} />
            ) : (
              <PlaceholderTab
                title="General"
                description="You don't have permission to edit this workspace."
              />
            ),
          },
          {
            key: 'appearance',
            label: 'Appearance',
            children: canManage ? (
              <AppearanceTab workspace={workspace} onUpdated={handleUpdated} />
            ) : (
              <PlaceholderTab
                title="Appearance"
                description="You don't have permission to edit this workspace."
              />
            ),
          },
          {
            key: 'members',
            label: 'Members',
            children: (
              <DashboardCard title="Members">
                <Typography.Paragraph type="secondary">
                  Member management has its own dedicated page with search, roles, and invitations.
                </Typography.Paragraph>
                <Link href={ROUTES.workspaceMembers(workspace.id)}>
                  <Button icon={<ArrowRight size={14} />}>Go to Members</Button>
                </Link>
              </DashboardCard>
            ),
          },
          {
            key: 'security',
            label: 'Security',
            children: (
              <PlaceholderTab
                title="Security"
                description="Workspace-level security policies (SSO, IP allowlists, session limits) are planned for a later phase."
              />
            ),
          },
          {
            key: 'billing',
            label: 'Billing',
            children: (
              <PlaceholderTab
                title="Billing"
                description="Billing and plan management are coming soon."
              />
            ),
          },
          {
            key: 'api',
            label: 'API',
            children: (
              <PlaceholderTab title="API" description="API keys and webhooks are coming soon." />
            ),
          },
          {
            key: 'integrations',
            label: 'Integrations',
            children: (
              <PlaceholderTab
                title="Integrations"
                description="Third-party integrations are coming soon."
              />
            ),
          },
          {
            key: 'audit-logs',
            label: 'Audit Logs',
            children: <AuditLogTab workspaceId={workspace.id} />,
          },
          ...(isOwner
            ? [
                {
                  key: 'danger-zone',
                  label: 'Danger Zone',
                  children: <DangerZoneTab workspace={workspace} onUpdated={handleUpdated} />,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
