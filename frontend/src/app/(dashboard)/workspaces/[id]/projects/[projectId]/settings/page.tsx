'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Flex, Typography } from 'antd';
import { ArrowRight, Plus, X } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { ChipsSkeleton } from '@/components/ui/ChipsSkeleton';
import { Input } from '@/components/ui/Input';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';
import { Tag } from '@/components/ui/Tag';
import { TextArea } from '@/components/ui/TextArea';
import { EmptyState } from '@/components/ui/EmptyState';
import { LabelBadge } from '@/components/project/LabelBadge';
import { PriorityBadge } from '@/components/project/PriorityBadge';
import { ProjectActivityTimeline } from '@/components/project/ProjectActivityTimeline';
import { ProjectCoverUpload } from '@/components/project/ProjectCoverUpload';
import { ProjectIconUpload } from '@/components/project/ProjectIconUpload';
import { StatusBadge } from '@/components/project/StatusBadge';
import { ConfirmationModal } from '@/components/workspace/ConfirmationModal';
import { ROUTES } from '@/constants/routes.constants';
import { useProject } from '@/hooks/useProject';
import { useProjectActivity } from '@/hooks/useProjectActivity';
import { useProjectLabels } from '@/hooks/useProjectLabels';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useProjectPriorities } from '@/hooks/useProjectPriorities';
import { useProjectStatuses } from '@/hooks/useProjectStatuses';
import { useProjectVersions } from '@/hooks/useProjectVersions';
import { projectApi } from '@/services/project.service';
import {
  ISSUE_TYPES,
  PROJECT_LIFECYCLE_STATUSES,
  PROJECT_PERMISSIONS,
  PROJECT_ROLES,
  PROJECT_VISIBILITIES,
  STATUS_CATEGORIES,
  type Project,
  type ProjectPermission,
  type ProjectRole,
} from '@/types/project.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { updateProjectSchema, type UpdateProjectFormValues } from '@/validators/project.schemas';

const VISIBILITY_OPTIONS = PROJECT_VISIBILITIES.map((value) => ({ value, label: value }));
const LIFECYCLE_OPTIONS = PROJECT_LIFECYCLE_STATUSES.map((value) => ({ value, label: value }));
const ISSUE_TYPE_OPTIONS = ISSUE_TYPES.map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));
const STATUS_CATEGORY_OPTIONS = STATUS_CATEGORIES.map((value) => ({ value, label: value }));

const ROLE_LABEL: Record<ProjectRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  developer: 'Developer',
  qa: 'QA',
  reporter: 'Reporter',
  guest: 'Guest',
};

const PERMISSION_LABEL: Record<ProjectPermission, string> = {
  'project:view': 'View project',
  'project:edit': 'Edit project',
  'project:delete': 'Delete project',
  'member:manage': 'Manage members',
  'settings:manage': 'Manage settings',
  'workflow:manage': 'Manage workflows',
  'board:manage': 'Manage boards',
  // Filled in for real in Phase 6 — see docs/phase-6-boards.md.
  'board:move_issue': 'Move issues on boards',
  // Filled in for real in Phase 7 — see docs/phase-7-sprints.md.
  'sprint:manage': 'Manage sprints, releases & versions',
  'sprint:plan': 'Move issues between backlog & sprint',
  // Filled in for real in Phase 5 — see docs/phase-5-issues.md.
  'issue:create': 'Create issues',
  'issue:edit': 'Edit issues',
  'issue:delete': 'Delete issues',
  'issue:assign': 'Assign issues',
  'issue:comment': 'Comment on issues',
  'issue:upload': 'Upload attachments',
  'issue:log_time': 'Log time',
  'issue:manage_watchers': 'Manage watchers',
};

function GeneralTab({ project, onUpdated }: { project: Project; onUpdated: (p: Project) => void }) {
  const { data: membersPage } = useProjectMembers(project.id, { limit: 100 });
  const assigneeOptions = (membersPage?.items ?? []).map((member) => ({
    value: member.user.id,
    label: `${member.user.firstName} ${member.user.lastName}`,
  }));

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProjectFormValues>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: {
      name: project.name,
      slug: project.slug,
      description: project.description,
      visibility: project.visibility,
      status: project.status,
      colorTheme: project.colorTheme,
      startDate: project.startDate ?? '',
      endDate: project.endDate ?? '',
      defaultAssigneeId: project.defaultAssigneeId ?? '',
      defaultIssueType: project.defaultIssueType,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const updated = await projectApi.update(project.id, values);
      onUpdated(updated);
      messageHelper.success('Project updated');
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
                  <FormItem label="Project name" error={errors.name?.message} required>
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
                name="visibility"
                render={({ field }) => (
                  <FormItem label="Visibility" error={errors.visibility?.message}>
                    <Select {...field} options={VISIBILITY_OPTIONS} />
                  </FormItem>
                )}
              />
            </div>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <FormItem label="Status" error={errors.status?.message}>
                    <Select {...field} options={LIFECYCLE_OPTIONS} />
                  </FormItem>
                )}
              />
            </div>
          </Flex>

          <Flex gap={16}>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="startDate"
                render={({ field }) => (
                  <FormItem label="Start date" error={errors.startDate?.message}>
                    <Input {...field} type="date" />
                  </FormItem>
                )}
              />
            </div>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="endDate"
                render={({ field }) => (
                  <FormItem label="End date" error={errors.endDate?.message}>
                    <Input {...field} type="date" />
                  </FormItem>
                )}
              />
            </div>
          </Flex>

          <Flex gap={16}>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="defaultAssigneeId"
                render={({ field }) => (
                  <FormItem label="Default assignee" error={errors.defaultAssigneeId?.message}>
                    <Select
                      {...field}
                      options={assigneeOptions}
                      allowClear
                      placeholder="No default assignee"
                    />
                  </FormItem>
                )}
              />
            </div>
            <div style={{ flex: 1 }}>
              <Controller
                control={control}
                name="defaultIssueType"
                render={({ field }) => (
                  <FormItem label="Default issue type" error={errors.defaultIssueType?.message}>
                    <Select {...field} options={ISSUE_TYPE_OPTIONS} />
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
  project,
  onUpdated,
}: {
  project: Project;
  onUpdated: (p: Project) => void;
}) {
  return (
    <Flex vertical gap={16}>
      <DashboardCard title="Icon">
        <ProjectIconUpload project={project} onUpdated={onUpdated} />
      </DashboardCard>
      <DashboardCard title="Cover image">
        <ProjectCoverUpload project={project} onUpdated={onUpdated} />
      </DashboardCard>
    </Flex>
  );
}

function PermissionsTab() {
  return (
    <DashboardCard title="Role permissions">
      <Flex vertical gap={16}>
        {PROJECT_ROLES.map((role) => (
          <div key={role}>
            <Typography.Text strong style={{ fontSize: 13.5 }}>
              {ROLE_LABEL[role]}
            </Typography.Text>
            <Flex gap={6} wrap="wrap" style={{ marginTop: 6 }}>
              {PROJECT_PERMISSIONS.map((permission) => (
                <Typography.Text
                  key={permission}
                  style={{
                    fontSize: 12,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'var(--tf-color-bg-subtle)',
                    color: 'var(--tf-color-text-tertiary)',
                  }}
                >
                  {PERMISSION_LABEL[permission]}
                </Typography.Text>
              ))}
            </Flex>
          </div>
        ))}
      </Flex>
    </DashboardCard>
  );
}

function IssueTypesTab() {
  return (
    <DashboardCard title="Issue types">
      <Typography.Paragraph type="secondary">
        Issue types are a fixed system list in this phase — pick the default one under the General
        tab. Custom, per-project issue types arrive with Issue Management (Phase 5).
      </Typography.Paragraph>
      <Flex gap={8} wrap="wrap">
        {ISSUE_TYPES.map((type) => (
          <Typography.Text
            key={type}
            style={{
              fontSize: 12.5,
              padding: '4px 10px',
              borderRadius: 999,
              background: 'var(--tf-color-bg-subtle)',
            }}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </Typography.Text>
        ))}
      </Flex>
    </DashboardCard>
  );
}

function LabelsTab({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const queryClient = useQueryClient();
  const { data: labels, isLoading } = useProjectLabels(projectId);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6b7280');
  const [isCreating, setIsCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['project-labels', projectId] });

  const handleCreate = async () => {
    if (!name.trim()) {
      return;
    }
    setIsCreating(true);
    try {
      await projectApi.createLabel(projectId, { name, color });
      setName('');
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (labelId: string) => {
    setBusyId(labelId);
    try {
      await projectApi.deleteLabel(projectId, labelId);
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardCard title="Labels">
      <Flex vertical gap={16}>
        {canManage && (
          <Flex gap={8}>
            <Input
              placeholder="Label name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              style={{ flex: 1 }}
            />
            <Input
              placeholder="#hex color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              style={{ width: 120 }}
            />
            <Button
              type="primary"
              icon={<Plus size={14} />}
              loading={isCreating}
              onClick={handleCreate}
            >
              Add
            </Button>
          </Flex>
        )}

        {isLoading ? (
          <ChipsSkeleton />
        ) : labels && labels.length > 0 ? (
          <Flex gap={8} wrap="wrap">
            {labels.map((label) => (
              <Flex key={label.id} align="center" gap={2}>
                <LabelBadge label={label} />
                {canManage && (
                  <Popconfirm title="Delete this label?" onConfirm={() => handleDelete(label.id)}>
                    <Button
                      type="text"
                      size="small"
                      icon={<X size={12} />}
                      loading={busyId === label.id}
                      aria-label="Delete label"
                    />
                  </Popconfirm>
                )}
              </Flex>
            ))}
          </Flex>
        ) : (
          <EmptyState description="No labels yet" />
        )}
      </Flex>
    </DashboardCard>
  );
}

function StatusesTab({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const queryClient = useQueryClient();
  const { data: statuses, isLoading } = useProjectStatuses(projectId);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#94a3b8');
  const [category, setCategory] = useState<(typeof STATUS_CATEGORIES)[number]>('todo');
  const [isCreating, setIsCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['project-statuses', projectId] });

  const handleCreate = async () => {
    if (!name.trim()) {
      return;
    }
    setIsCreating(true);
    try {
      await projectApi.createStatus(projectId, { name, color, category });
      setName('');
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (statusId: string) => {
    setBusyId(statusId);
    try {
      await projectApi.deleteStatus(projectId, statusId);
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardCard title="Statuses">
      <Flex vertical gap={16}>
        {canManage && (
          <Flex gap={8}>
            <Input
              placeholder="Status name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              style={{ flex: 1 }}
            />
            <Select
              value={category}
              onChange={setCategory}
              options={STATUS_CATEGORY_OPTIONS}
              style={{ width: 130 }}
            />
            <Input
              placeholder="#hex color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              style={{ width: 120 }}
            />
            <Button
              type="primary"
              icon={<Plus size={14} />}
              loading={isCreating}
              onClick={handleCreate}
            >
              Add
            </Button>
          </Flex>
        )}

        {isLoading ? (
          <ChipsSkeleton />
        ) : statuses && statuses.length > 0 ? (
          <Flex gap={8} wrap="wrap">
            {statuses.map((status) => (
              <Flex key={status.id} align="center" gap={2}>
                <StatusBadge status={status} />
                {canManage && (
                  <Popconfirm title="Delete this status?" onConfirm={() => handleDelete(status.id)}>
                    <Button
                      type="text"
                      size="small"
                      icon={<X size={12} />}
                      loading={busyId === status.id}
                      aria-label="Delete status"
                    />
                  </Popconfirm>
                )}
              </Flex>
            ))}
          </Flex>
        ) : (
          <EmptyState description="No statuses yet" />
        )}
      </Flex>
    </DashboardCard>
  );
}

function PrioritiesTab({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const queryClient = useQueryClient();
  const { data: priorities, isLoading } = useProjectPriorities(projectId);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#94a3b8');
  const [isCreating, setIsCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['project-priorities', projectId] });

  const handleCreate = async () => {
    if (!name.trim()) {
      return;
    }
    setIsCreating(true);
    try {
      await projectApi.createPriority(projectId, { name, color });
      setName('');
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (priorityId: string) => {
    setBusyId(priorityId);
    try {
      await projectApi.deletePriority(projectId, priorityId);
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardCard title="Priorities">
      <Flex vertical gap={16}>
        {canManage && (
          <Flex gap={8}>
            <Input
              placeholder="Priority name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              style={{ flex: 1 }}
            />
            <Input
              placeholder="#hex color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              style={{ width: 120 }}
            />
            <Button
              type="primary"
              icon={<Plus size={14} />}
              loading={isCreating}
              onClick={handleCreate}
            >
              Add
            </Button>
          </Flex>
        )}

        {isLoading ? (
          <ChipsSkeleton />
        ) : priorities && priorities.length > 0 ? (
          <Flex gap={8} wrap="wrap">
            {priorities.map((priority) => (
              <Flex key={priority.id} align="center" gap={2}>
                <PriorityBadge priority={priority} />
                {canManage && (
                  <Popconfirm
                    title="Delete this priority?"
                    onConfirm={() => handleDelete(priority.id)}
                  >
                    <Button
                      type="text"
                      size="small"
                      icon={<X size={12} />}
                      loading={busyId === priority.id}
                      aria-label="Delete priority"
                    />
                  </Popconfirm>
                )}
              </Flex>
            ))}
          </Flex>
        ) : (
          <EmptyState description="No priorities yet" />
        )}
      </Flex>
    </DashboardCard>
  );
}

function VersionsTab({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const queryClient = useQueryClient();
  const { data: versions, isLoading } = useProjectVersions(projectId);
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['project-versions', projectId] });

  const handleCreate = async () => {
    if (!name.trim()) {
      return;
    }
    setIsCreating(true);
    try {
      await projectApi.createVersion(projectId, { name });
      setName('');
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (versionId: string) => {
    setBusyId(versionId);
    try {
      await projectApi.deleteVersion(projectId, versionId);
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardCard title="Versions">
      <Flex vertical gap={16}>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          A per-project list of Fix/Affected versions issues can reference. Independent from Releases
          — attach a version to a release once it ships.
        </Typography.Paragraph>
        {canManage && (
          <Flex gap={8}>
            <Input
              placeholder="Version name (e.g. v1.2.0)"
              value={name}
              onChange={(event) => setName(event.target.value)}
              style={{ flex: 1 }}
            />
            <Button
              type="primary"
              icon={<Plus size={14} />}
              loading={isCreating}
              onClick={handleCreate}
            >
              Add
            </Button>
          </Flex>
        )}

        {isLoading ? (
          <ChipsSkeleton />
        ) : versions && versions.length > 0 ? (
          <Flex gap={8} wrap="wrap">
            {versions.map((version) => (
              <Flex key={version.id} align="center" gap={2}>
                <Tag color={version.isReleased ? 'green' : undefined}>{version.name}</Tag>
                {canManage && (
                  <Popconfirm title="Delete this version?" onConfirm={() => handleDelete(version.id)}>
                    <Button
                      type="text"
                      size="small"
                      icon={<X size={12} />}
                      loading={busyId === version.id}
                      aria-label="Delete version"
                    />
                  </Popconfirm>
                )}
              </Flex>
            ))}
          </Flex>
        ) : (
          <EmptyState description="No versions yet" />
        )}
      </Flex>
    </DashboardCard>
  );
}

function PlaceholderTab({ title, description }: { title: string; description: string }) {
  return (
    <DashboardCard title={title}>
      <Typography.Text type="secondary">{description}</Typography.Text>
    </DashboardCard>
  );
}

function AuditLogTab({ projectId }: { projectId: string }) {
  const { data: activity, isLoading } = useProjectActivity(projectId, 50);
  return (
    <DashboardCard title="Audit log" bodyStyle={{ maxHeight: 480, overflowY: 'auto' }}>
      {isLoading ? (
        <ListRowsSkeleton rows={5} avatarSize={32} lines={1} />
      ) : (
        <ProjectActivityTimeline activity={activity ?? []} />
      )}
    </DashboardCard>
  );
}

function DangerZoneTab({
  project,
  workspaceId,
  onUpdated,
}: {
  project: Project;
  workspaceId: string;
  onUpdated: (p: Project) => void;
}) {
  const router = useRouter();
  const [isArchiving, setIsArchiving] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const isArchived = project.status === 'archived';

  const handleArchiveToggle = async () => {
    setIsArchiving(true);
    try {
      const updated = isArchived
        ? await projectApi.restore(project.id)
        : await projectApi.archive(project.id);
      onUpdated(updated);
      messageHelper.success(isArchived ? 'Project restored' : 'Project archived');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsArchiving(false);
    }
  };

  const handleDuplicate = async () => {
    setIsDuplicating(true);
    try {
      const copy = await projectApi.duplicate(project.id, {});
      messageHelper.success('Project duplicated');
      router.push(ROUTES.projectDashboard(workspaceId, copy.id));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
      setIsDuplicating(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await projectApi.remove(project.id);
      messageHelper.success('Project deleted');
      router.push(ROUTES.workspaceProjects(workspaceId));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
      setIsDeleting(false);
    }
  };

  return (
    <Flex vertical gap={16}>
      <DashboardCard title="Duplicate project">
        <Typography.Paragraph type="secondary">
          Creates a copy of this project&apos;s labels, statuses, and priorities under a new name.
          Members and issues are not copied — you&apos;ll own the new project.
        </Typography.Paragraph>
        <Button loading={isDuplicating} onClick={handleDuplicate}>
          Duplicate project
        </Button>
      </DashboardCard>

      <DashboardCard title={isArchived ? 'Restore project' : 'Archive project'}>
        <Typography.Paragraph type="secondary">
          {isArchived
            ? 'Restoring makes this project active again for every member.'
            : 'Archiving hides this project from active lists without deleting any data. You can restore it anytime.'}
        </Typography.Paragraph>
        <Button loading={isArchiving} onClick={handleArchiveToggle}>
          {isArchived ? 'Restore project' : 'Archive project'}
        </Button>
      </DashboardCard>

      <DashboardCard title="Delete project" style={{ borderColor: 'var(--tf-color-danger)' }}>
        <Typography.Paragraph type="secondary">
          This permanently deletes the project, its members, labels, statuses, and priorities.
          Activity history is kept for audit purposes but the project itself cannot be recovered.
        </Typography.Paragraph>
        <Button danger onClick={() => setDeleteOpen(true)}>
          Delete project
        </Button>
      </DashboardCard>

      <ConfirmationModal
        open={deleteOpen}
        title="Delete this project?"
        description="This cannot be undone. All members will immediately lose access."
        confirmText={project.key}
        confirmLabel="Delete project"
        loading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </Flex>
  );
}

export default function ProjectSettingsPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const queryClient = useQueryClient();
  const { data: project, isLoading } = useProject(projectId);

  if (isLoading || !project) {
    return <Loader fullScreen description="Loading settings…" />;
  }

  const handleUpdated = (updated: Project) => {
    queryClient.setQueryData(['project', projectId], updated);
    queryClient.setQueryData(
      ['projects', 'selector', workspaceId],
      (page: { items: Project[]; nextCursor: string | null } | undefined) =>
        page
          ? { ...page, items: page.items.map((item) => (item.id === updated.id ? updated : item)) }
          : page,
    );
  };

  const canManage = project.myPermissions.includes('settings:manage');
  const isOwner = project.myRole === 'owner';

  return (
    <div>
      <PageHeader title="Project settings" subtitle={project.name} />

      <Tabs
        defaultActiveKey="general"
        items={[
          {
            key: 'general',
            label: 'General',
            children: canManage ? (
              <GeneralTab project={project} onUpdated={handleUpdated} />
            ) : (
              <PlaceholderTab
                title="General"
                description="You don't have permission to edit this project."
              />
            ),
          },
          {
            key: 'appearance',
            label: 'Appearance',
            children: canManage ? (
              <AppearanceTab project={project} onUpdated={handleUpdated} />
            ) : (
              <PlaceholderTab
                title="Appearance"
                description="You don't have permission to edit this project."
              />
            ),
          },
          {
            key: 'members',
            label: 'Members',
            children: (
              <DashboardCard title="Members">
                <Typography.Paragraph type="secondary">
                  Member management has its own dedicated page with search, roles, and ownership
                  transfer.
                </Typography.Paragraph>
                <Link href={ROUTES.projectMembers(workspaceId, projectId)}>
                  <Button icon={<ArrowRight size={14} />}>Go to Members</Button>
                </Link>
              </DashboardCard>
            ),
          },
          { key: 'permissions', label: 'Permissions', children: <PermissionsTab /> },
          { key: 'issue-types', label: 'Issue Types', children: <IssueTypesTab /> },
          {
            key: 'labels',
            label: 'Labels',
            children: <LabelsTab projectId={projectId} canManage={canManage} />,
          },
          {
            key: 'statuses',
            label: 'Statuses',
            children: <StatusesTab projectId={projectId} canManage={canManage} />,
          },
          {
            key: 'priorities',
            label: 'Priorities',
            children: <PrioritiesTab projectId={projectId} canManage={canManage} />,
          },
          {
            key: 'versions',
            label: 'Versions',
            children: <VersionsTab projectId={projectId} canManage={canManage} />,
          },
          {
            key: 'automation',
            label: 'Automation',
            children: (
              <PlaceholderTab
                title="Automation"
                description="Workflow automation is coming soon."
              />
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
          { key: 'audit-log', label: 'Audit Log', children: <AuditLogTab projectId={projectId} /> },
          ...(isOwner
            ? [
                {
                  key: 'danger-zone',
                  label: 'Danger Zone',
                  children: (
                    <DangerZoneTab
                      project={project}
                      workspaceId={workspaceId}
                      onUpdated={handleUpdated}
                    />
                  ),
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
