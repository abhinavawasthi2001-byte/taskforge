'use client';

import { Flex } from 'antd';
import { Crown, Search, UserPlus } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { Select } from '@/components/ui/Select';
import { AddProjectMemberModal } from '@/components/project/AddProjectMemberModal';
import { ProjectMemberCard } from '@/components/project/ProjectMemberCard';
import { ProjectMemberStatusBadge } from '@/components/project/ProjectMemberStatusBadge';
import { ProjectRoleBadge } from '@/components/project/ProjectRoleBadge';
import { useProject } from '@/hooks/useProject';
import { projectApi } from '@/services/project.service';
import {
  ASSIGNABLE_PROJECT_ROLES,
  type ProjectMember,
  type ProjectRole,
} from '@/types/project.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import type { UpdateProjectMemberFormValues } from '@/validators/project.schemas';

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
const PAGE_SIZE = 20;

export default function ProjectMembersPage() {
  const { projectId } = useParams<{ id: string; projectId: string }>();
  const { data: project } = useProject(projectId);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<ProjectMember[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);

  const canManage = project?.myPermissions.includes('member:manage') ?? false;
  const isOwner = project?.myRole === 'owner';

  const loadFirstPage = useCallback(() => {
    setIsLoading(true);
    projectApi
      .listMembers(projectId, { search: search || undefined, limit: PAGE_SIZE })
      .then((page) => {
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => setIsLoading(false));
  }, [projectId, search]);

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
      const page = await projectApi.listMembers(projectId, {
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
    member: ProjectMember,
    role: UpdateProjectMemberFormValues['role'],
  ) => {
    setBusyMemberId(member.id);
    try {
      const updated = await projectApi.updateMember(projectId, member.id, { role });
      setItems((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      messageHelper.success('Role updated');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleStatusToggle = async (member: ProjectMember) => {
    const nextStatus = member.status === 'active' ? 'suspended' : 'active';
    setBusyMemberId(member.id);
    try {
      const updated = await projectApi.updateMember(projectId, member.id, { status: nextStatus });
      setItems((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      messageHelper.success(nextStatus === 'active' ? 'Member reinstated' : 'Member suspended');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRemove = async (member: ProjectMember) => {
    setBusyMemberId(member.id);
    try {
      await projectApi.removeMember(projectId, member.id);
      setItems((previous) => previous.filter((item) => item.id !== member.id));
      messageHelper.success('Member removed');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleTransferOwnership = async (member: ProjectMember) => {
    setBusyMemberId(member.id);
    try {
      await projectApi.transferOwnership(projectId, member.id);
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
        subtitle="Everyone with access to this project"
        extra={
          canManage && (
            <Button type="primary" icon={<UserPlus size={14} />} onClick={() => setAddOpen(true)}>
              Add member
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

      <DataTable<ProjectMember>
        storageKey="project-members-table"
        rowKey="id"
        loading={isLoading}
        dataSource={items}
        pagination={false}
        columns={[
          {
            title: 'Member',
            key: 'member',
            render: (_, member) => <ProjectMemberCard user={member.user} />,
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
                  style={{ width: 150 }}
                />
              ) : (
                <ProjectRoleBadge role={member.role} />
              ),
          },
          {
            title: 'Status',
            key: 'status',
            render: (_, member) => <ProjectMemberStatusBadge status={member.status} />,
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
                      description={`${member.user.firstName} will become the new owner and you'll become a manager.`}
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
                        description="They'll lose access to this project immediately."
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

      {project && (
        <AddProjectMemberModal
          open={addOpen}
          projectId={projectId}
          workspaceId={project.workspaceId}
          existingUserIds={items.map((member) => member.user.id)}
          onClose={() => setAddOpen(false)}
          onAdded={loadFirstPage}
        />
      )}
    </div>
  );
}
