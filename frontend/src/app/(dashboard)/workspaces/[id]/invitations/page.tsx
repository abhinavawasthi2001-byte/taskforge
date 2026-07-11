'use client';

import { Flex } from 'antd';
import { RefreshCw, Search, UserPlus, X } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { Select } from '@/components/ui/Select';
import { InvitationStatusBadge } from '@/components/workspace/InvitationStatusBadge';
import { InviteMembersModal } from '@/components/workspace/InviteMembersModal';
import { RoleBadge } from '@/components/workspace/RoleBadge';
import { useWorkspace } from '@/hooks/useWorkspace';
import { workspaceApi } from '@/services/workspace.service';
import type { InvitationStatus, WorkspaceInvitation } from '@/types/workspace.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const STATUS_OPTIONS: { value: InvitationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
];

const PAGE_SIZE = 20;

export default function WorkspaceInvitationsPage() {
  const { id } = useParams<{ id: string }>();
  const { data: workspace } = useWorkspace(id);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<InvitationStatus | 'all'>('all');
  const [items, setItems] = useState<WorkspaceInvitation[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const canInvite = workspace?.myPermissions.includes('member:invite') ?? false;

  const loadFirstPage = useCallback(() => {
    setIsLoading(true);
    workspaceApi
      .listInvitations(id, {
        search: search || undefined,
        status: status === 'all' ? undefined : status,
        limit: PAGE_SIZE,
      })
      .then((page) => {
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => setIsLoading(false));
  }, [id, search, status]);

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
      const page = await workspaceApi.listInvitations(id, {
        search: search || undefined,
        status: status === 'all' ? undefined : status,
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

  const handleResend = async (invitation: WorkspaceInvitation) => {
    setBusyId(invitation.id);
    try {
      const updated = await workspaceApi.resendInvitation(invitation.id);
      setItems((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      messageHelper.success('Invitation resent');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (invitation: WorkspaceInvitation) => {
    setBusyId(invitation.id);
    try {
      await workspaceApi.cancelInvitation(invitation.id);
      setItems((previous) =>
        previous.map((item) =>
          item.id === invitation.id ? { ...item, status: 'cancelled' as const } : item,
        ),
      );
      messageHelper.success('Invitation cancelled');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Invitations"
        subtitle="Pending and past invitations for this workspace"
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

      <Flex gap={12} style={{ marginBottom: 16 }} wrap="wrap">
        <Input
          prefix={<Search size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />}
          placeholder="Search by email"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          style={{ width: 260 }}
          allowClear
        />
        <Select
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
          style={{ width: 180 }}
        />
      </Flex>

      <DataTable<WorkspaceInvitation>
        storageKey="workspace-invitations-table"
        rowKey="id"
        loading={isLoading}
        dataSource={items}
        pagination={false}
        columns={[
          { title: 'Email', dataIndex: 'email', key: 'email' },
          {
            title: 'Role',
            key: 'role',
            render: (_, invitation) => <RoleBadge role={invitation.role} />,
          },
          {
            title: 'Status',
            key: 'status',
            render: (_, invitation) => <InvitationStatusBadge status={invitation.status} />,
          },
          {
            title: 'Invited by',
            key: 'invitedBy',
            render: (_, invitation) =>
              invitation.invitedBy
                ? `${invitation.invitedBy.firstName} ${invitation.invitedBy.lastName}`
                : '—',
          },
          {
            title: 'Sent',
            key: 'createdAt',
            render: (_, invitation) => formatRelativeTime(invitation.createdAt),
          },
          {
            title: '',
            key: 'actions',
            render: (_, invitation) =>
              invitation.status === 'pending' && canInvite ? (
                <Flex gap={8} justify="end">
                  <Button
                    size="small"
                    icon={<RefreshCw size={13} />}
                    loading={busyId === invitation.id}
                    onClick={() => handleResend(invitation)}
                  >
                    Resend
                  </Button>
                  <Popconfirm
                    title="Cancel this invitation?"
                    onConfirm={() => handleCancel(invitation)}
                  >
                    <Button
                      danger
                      size="small"
                      icon={<X size={13} />}
                      loading={busyId === invitation.id}
                    >
                      Cancel
                    </Button>
                  </Popconfirm>
                </Flex>
              ) : null,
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
