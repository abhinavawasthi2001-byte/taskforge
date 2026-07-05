'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { FormItem } from '@/components/ui/FormItem';
import { messageHelper } from '@/components/ui/messageHelper';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { useWorkspaceMembers } from '@/hooks/useWorkspaceMembers';
import { projectApi } from '@/services/project.service';
import { ASSIGNABLE_PROJECT_ROLES, type ProjectRole } from '@/types/project.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import {
  addProjectMemberSchema,
  type AddProjectMemberFormValues,
} from '@/validators/project.schemas';

const ROLE_LABEL: Record<ProjectRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  developer: 'Developer',
  qa: 'QA',
  reporter: 'Reporter',
  guest: 'Guest',
};

const ROLE_OPTIONS = ASSIGNABLE_PROJECT_ROLES.map((role) => ({
  value: role,
  label: ROLE_LABEL[role],
}));

interface AddProjectMemberModalProps {
  open: boolean;
  projectId: string;
  workspaceId: string;
  existingUserIds: string[];
  onClose: () => void;
  onAdded: () => void;
}

/**
 * Picks from the parent workspace's existing members (bounded to the
 * first 100 — a searchable dropdown, not the full paginated Workspace
 * Members page) rather than an email invitation flow: a project member
 * must already belong to the workspace, so there's nothing to invite.
 */
export function AddProjectMemberModal({
  open,
  projectId,
  workspaceId,
  existingUserIds,
  onClose,
  onAdded,
}: AddProjectMemberModalProps) {
  const { data: workspaceMembersPage } = useWorkspaceMembers(workspaceId, { limit: 100 });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddProjectMemberFormValues>({
    resolver: zodResolver(addProjectMemberSchema),
    defaultValues: { userId: '', role: 'developer' },
  });

  const memberOptions = useMemo(() => {
    const existing = new Set(existingUserIds);
    return (workspaceMembersPage?.items ?? [])
      .filter((member) => !existing.has(member.user.id))
      .map((member) => ({
        value: member.user.id,
        label: `${member.user.firstName} ${member.user.lastName} (@${member.user.username})`,
      }));
  }, [workspaceMembersPage, existingUserIds]);

  const handleClose = () => {
    reset({ userId: '', role: 'developer' });
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      await projectApi.addMember(projectId, values);
      messageHelper.success('Member added');
      onAdded();
      handleClose();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  });

  return (
    <Modal
      title="Add member"
      open={open}
      onCancel={handleClose}
      onOk={onSubmit}
      okText="Add member"
      confirmLoading={isSubmitting}
      destroyOnHidden
    >
      <Controller
        control={control}
        name="userId"
        render={({ field }) => (
          <FormItem label="Workspace member" error={errors.userId?.message} required>
            <Select
              {...field}
              options={memberOptions}
              showSearch
              optionFilterProp="label"
              placeholder="Search by name or username"
              notFoundContent="No eligible workspace members found"
            />
          </FormItem>
        )}
      />
      <Controller
        control={control}
        name="role"
        render={({ field }) => (
          <FormItem label="Role" error={errors.role?.message} required>
            <Select {...field} options={ROLE_OPTIONS} />
          </FormItem>
        )}
      />
    </Modal>
  );
}
