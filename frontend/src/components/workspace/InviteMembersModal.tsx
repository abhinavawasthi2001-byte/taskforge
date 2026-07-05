'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Divider, Flex, Typography } from 'antd';
import { Copy, Link2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { workspaceApi } from '@/services/workspace.service';
import { INVITEABLE_ROLES, type WorkspaceRole } from '@/types/workspace.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import {
  inviteMembersSchema,
  type CreateInviteLinkFormValues,
  type InviteMembersFormValues,
} from '@/validators/workspace.schemas';

const ROLE_LABEL: Record<WorkspaceRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  project_manager: 'Project Manager',
  developer: 'Developer',
  reporter: 'Reporter',
  guest: 'Guest',
};

const ROLE_OPTIONS = INVITEABLE_ROLES.map((role) => ({
  value: role,
  label: ROLE_LABEL[role],
}));

interface InviteMembersModalProps {
  open: boolean;
  workspaceId: string;
  onClose: () => void;
  onInvited: () => void;
}

/**
 * Two ways to bring someone in: email invitations (one row per invitee,
 * each with its own role) and a reusable invite link (one role, share the
 * URL however). Both hit the same workspace but are otherwise independent
 * flows, so they're two sections in one modal rather than two modals.
 */
export function InviteMembersModal({
  open,
  workspaceId,
  onClose,
  onInvited,
}: InviteMembersModalProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<InviteMembersFormValues>({
    resolver: zodResolver(inviteMembersSchema),
    defaultValues: { invites: [{ email: '', role: 'developer' }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'invites' });

  const [linkRole, setLinkRole] = useState<CreateInviteLinkFormValues['role']>('developer');
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);

  const handleClose = () => {
    reset({ invites: [{ email: '', role: 'developer' }] });
    setInviteLink(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      const summary = await workspaceApi.inviteMembers(workspaceId, values);
      if (summary.sent.length > 0) {
        messageHelper.success(
          `Sent ${summary.sent.length} invitation${summary.sent.length === 1 ? '' : 's'}`,
        );
      }
      if (summary.skipped.length > 0) {
        summary.skipped.forEach((skip) => messageHelper.warning(`${skip.email}: ${skip.reason}`));
      }
      onInvited();
      handleClose();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  });

  const handleGenerateLink = async () => {
    setIsGeneratingLink(true);
    try {
      const link = await workspaceApi.createInviteLink(workspaceId, { role: linkRole });
      setInviteLink(link.url);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const handleCopyLink = async () => {
    if (!inviteLink) {
      return;
    }
    await navigator.clipboard.writeText(inviteLink);
    messageHelper.success('Invite link copied');
  };

  return (
    <Modal
      title="Invite members"
      open={open}
      onCancel={handleClose}
      footer={null}
      destroyOnHidden
      width={560}
    >
      <form onSubmit={onSubmit}>
        <Flex vertical gap={12}>
          {fields.map((field, index) => (
            <Flex key={field.id} gap={8} align="flex-start">
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name={`invites.${index}.email`}
                  render={({ field: emailField, fieldState }) => (
                    <FormItem error={fieldState.error?.message}>
                      <Input {...emailField} placeholder="name@company.com" />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ width: 180 }}>
                <Controller
                  control={control}
                  name={`invites.${index}.role`}
                  render={({ field: roleField, fieldState }) => (
                    <FormItem error={fieldState.error?.message}>
                      <Select {...roleField} options={ROLE_OPTIONS} />
                    </FormItem>
                  )}
                />
              </div>
              <Button
                type="text"
                danger
                icon={<Trash2 size={14} />}
                onClick={() => remove(index)}
                disabled={fields.length === 1}
                aria-label="Remove invite"
                style={{ marginTop: 4 }}
              />
            </Flex>
          ))}

          <Button
            type="dashed"
            icon={<Plus size={14} />}
            onClick={() => append({ email: '', role: 'developer' })}
            disabled={fields.length >= 50}
          >
            Add another
          </Button>

          <Flex justify="end" gap={8}>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={isSubmitting}>
              Send invitations
            </Button>
          </Flex>
        </Flex>
      </form>

      <Divider />

      <Flex vertical gap={12}>
        <Typography.Text strong style={{ fontSize: 13.5 }}>
          Or share an invite link
        </Typography.Text>
        <Flex gap={8}>
          <Select
            value={linkRole}
            onChange={setLinkRole}
            options={ROLE_OPTIONS}
            style={{ width: 180 }}
          />
          <Button
            icon={<Link2 size={14} />}
            loading={isGeneratingLink}
            onClick={handleGenerateLink}
          >
            Generate link
          </Button>
        </Flex>
        {inviteLink && (
          <Flex gap={8}>
            <Input value={inviteLink} readOnly />
            <Button icon={<Copy size={14} />} onClick={handleCopyLink} aria-label="Copy link" />
          </Flex>
        )}
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          Anyone with this link can join as {ROLE_LABEL[linkRole]}. Expires in 30 days.
        </Typography.Text>
      </Flex>
    </Modal>
  );
}
