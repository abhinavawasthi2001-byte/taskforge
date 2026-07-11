'use client';

import { Flex } from 'antd';
import { Crown, Search, UserPlus } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { DataTable } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { Select } from '@/components/ui/Select';
import { InviteMembersModal } from '@/components/workspace/InviteMembersModal';
import { MemberCard } from '@/components/workspace/MemberCard';
import { MemberStatusBadge } from '@/components/workspace/MemberStatusBadge';
import { RoleBadge } from '@/components/workspace/RoleBadge';
import { useWorkspace } from '@/hooks/useWorkspace';
import { workspaceApi } from '@/services/workspace.service';
import {
  INVITEABLE_ROLES,
  type WorkspaceMember,
  type WorkspaceRole,
} from '@/types/workspace.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import type { UpdateMemberFormValues } from '@/validators/workspace.schemas';

const ROLE_LABEL: Record<WorkspaceRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  project_manager: 'Project Manager',
  developer: 'Developer',
  reporter: 'Reporter',
  guest: 'Guest',
};

const ROLE_OPTIONS = INVITEABLE_ROLES.map((role) => ({ value: role, label: ROLE_LABEL[role] }));
const PAGE_SIZE = 20;

export default function WorkspaceMembersPage() {
  const { id } = useParams<{ id: string }>();
  const { data: workspace } = useWorkspace(id);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<WorkspaceMember[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);

  const canManage = workspace?.myPermissions.includes('member:manage') ?? false;
  const canInvite = workspace?.myPermissions.includes('member:invite') ?? false;
  const isOwner = workspace?.myRole === 'owner';

  const loadFirstPage = useCallback(() => {
    setIsLoading(true);
    workspaceApi
      .listMembers(id, { search: search || undefined, limit: PAGE_SIZE })
      .then((page) => {
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => setIsLoading(false));
  }, [id, search]);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  const handleLoadMore = async () => {
    if (!cursor) {
      return;
    }
    setIsLoadingMore(true);
    try {
      const page = await workspaceApi.listMembers(id, {
        search: search || undefined,
        limit: PAGE_SIZE,
        cursor,
      });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleRoleChange = async (
    member: WorkspaceMember,
    role: UpdateMemberFormValues['role'],
  ) => {
    setBusyMemberId(member.id);
    try {
      const updated = await workspaceApi.updateMember(id, member.id, { role });
      setItems((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      messageHelper.success('Role updated');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleStatusToggle = async (member: WorkspaceMember) => {
    const nextStatus = member.status === 'active' ? 'suspended' : 'active';
    setBusyMemberId(member.id);
    try {
      const updated = await workspaceApi.updateMember(id, member.id, { status: nextStatus });
      setItems((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      messageHelper.success(nextStatus === 'active' ? 'Member reinstated' : 'Member suspended');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRemove = async (member: WorkspaceMember) => {
    setBusyMemberId(member.id);
    try {
      await workspaceApi.removeMember(id, member.id);
      setItems((previous) => previous.filter((item) => item.id !== member.id));
      messageHelper.success('Member removed');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleTransferOwnership = async (member: WorkspaceMember) => {
    setBusyMemberId(member.id);
    try {
      await workspaceApi.transferOwnership(id, member.id);
      messageHelper.success(`Ownership transferred to ${member.user.firstName}`);
      loadFirstPage();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyMemberId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Members"
        subtitle="Everyone with access to this workspace"
        extra={
          canInvite && (
            <Button
              type="primary"
              icon={<UserPlus size={14} />}
              onClick={() => setInviteOpen(true)}
            >
              Invite members
            </Button>
          )
        }
      />

      <Flex style={{ marginBottom: 16 }}>
        <Input
          prefix={<Search size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />}
          placeholder="Search by name, email, or username"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          style={{ width: 320 }}
          allowClear
        />
      </Flex>

      <DataTable<WorkspaceMember>
        storageKey="workspace-members-table"
        rowKey="id"
        loading={isLoading}
        dataSource={items}
        pagination={false}
        columns={[
          {
            title: 'Member',
            key: 'member',
            render: (_, member) => <MemberCard user={member.user} />,
          },
          {
            title: 'Role',
            key: 'role',
            render: (_, member) =>
              canManage && member.role !== 'owner' ? (
                <Select
                  size="small"
                  value={member.role}
                  options={ROLE_OPTIONS}
                  disabled={busyMemberId === member.id}
                  onChange={(role) => handleRoleChange(member, role)}
                  style={{ width: 160 }}
                />
              ) : (
                <RoleBadge role={member.role} />
              ),
          },
          {
            title: 'Status',
            key: 'status',
            render: (_, member) => <MemberStatusBadge status={member.status} />,
          },
          {
            title: 'Joined',
            key: 'joinedAt',
            render: (_, member) => formatRelativeTime(member.joinedAt),
          },
          {
            title: '',
            key: 'actions',
            render: (_, member) =>
              member.role === 'owner' ? null : (
                <Flex gap={8} justify="end">
                  {isOwner && (
                    <Popconfirm
                      title="Transfer ownership?"
                      description={`${member.user.firstName} will become the new owner and you'll become an admin.`}
                      onConfirm={() => handleTransferOwnership(member)}
                    >
                      <Button
                        size="small"
                        icon={<Crown size={13} />}
                        loading={busyMemberId === member.id}
                      >
                        Make owner
                      </Button>
                    </Popconfirm>
                  )}
                  {canManage && (
                    <>
                      <Button
                        size="small"
                        loading={busyMemberId === member.id}
                        onClick={() => handleStatusToggle(member)}
                      >
                        {member.status === 'active' ? 'Suspend' : 'Reinstate'}
                      </Button>
                      <Popconfirm
                        title="Remove this member?"
                        description="They'll lose access to this workspace immediately."
                        onConfirm={() => handleRemove(member)}
                      >
                        <Button danger size="small" loading={busyMemberId === member.id}>
                          Remove
                        </Button>
                      </Popconfirm>
                    </>
                  )}
                </Flex>
              ),
          },
        ]}
      />

      {cursor && (
        <Flex justify="center" style={{ marginTop: 16 }}>
          <Button loading={isLoadingMore} onClick={handleLoadMore}>
            Load more
          </Button>
        </Flex>
      )}

      {workspace && (
        <InviteMembersModal
          open={inviteOpen}
          workspaceId={id}
          onClose={() => setInviteOpen(false)}
          onInvited={loadFirstPage}
        />
      )}
    </div>
  );
}
