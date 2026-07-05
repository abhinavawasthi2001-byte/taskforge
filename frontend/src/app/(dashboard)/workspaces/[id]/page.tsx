'use client';

import { Col, Row, Typography } from 'antd';
import { Settings, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { Loader } from '@/components/ui/Loader';
import { PageHeader } from '@/components/ui/PageHeader';
import { ActivityTimeline } from '@/components/workspace/ActivityTimeline';
import { InviteMembersModal } from '@/components/workspace/InviteMembersModal';
import { MemberCard } from '@/components/workspace/MemberCard';
import { VisibilityBadge } from '@/components/workspace/VisibilityBadge';
import { WorkspaceAvatar } from '@/components/workspace/WorkspaceAvatar';
import { WorkspaceStatistics } from '@/components/workspace/WorkspaceStatistics';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspace } from '@/hooks/useWorkspace';
import { useWorkspaceActivity } from '@/hooks/useWorkspaceActivity';
import { useWorkspaceMembers } from '@/hooks/useWorkspaceMembers';
import { useWorkspaceStatistics } from '@/hooks/useWorkspaceStatistics';

export default function WorkspaceDashboardPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [inviteOpen, setInviteOpen] = useState(false);

  const { data: workspace, isLoading } = useWorkspace(id);
  const { data: statistics } = useWorkspaceStatistics(id);
  const { data: activity } = useWorkspaceActivity(id, 8);
  const { data: membersPage } = useWorkspaceMembers(id, { limit: 5 });

  if (isLoading || !workspace) {
    return <Loader fullScreen description="Loading workspace…" />;
  }

  const canInvite = workspace.myPermissions.includes('member:invite');
  const canManage = workspace.myPermissions.includes('workspace:manage');

  return (
    <div>
      <PageHeader
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <WorkspaceAvatar workspace={workspace} size={32} />
            {workspace.name}
          </div>
        }
        subtitle={workspace.description || 'No description'}
        extra={
          <>
            {canInvite && (
              <Button icon={<UserPlus size={14} />} onClick={() => setInviteOpen(true)}>
                Invite members
              </Button>
            )}
            {canManage && (
              <Link href={ROUTES.workspaceSettings(id)}>
                <Button icon={<Settings size={14} />}>Settings</Button>
              </Link>
            )}
          </>
        }
      />

      <div style={{ marginBottom: 16 }}>
        <VisibilityBadge visibility={workspace.visibility} />
      </div>

      {statistics && (
        <div style={{ marginBottom: 24 }}>
          <WorkspaceStatistics statistics={statistics} />
        </div>
      )}

      <Row gutter={16}>
        <Col xs={24} lg={14}>
          <DashboardCard title="Recent Activity">
            <ActivityTimeline activity={activity ?? []} />
          </DashboardCard>
        </Col>
        <Col xs={24} lg={10}>
          <DashboardCard
            title="Members"
            extra={
              <Link href={ROUTES.workspaceMembers(id)}>
                <Typography.Link style={{ fontSize: 13 }}>View all</Typography.Link>
              </Link>
            }
          >
            {membersPage && membersPage.items.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {membersPage.items.map((member) => (
                  <MemberCard key={member.id} user={member.user} />
                ))}
              </div>
            ) : (
              <Typography.Text type="secondary">No members yet</Typography.Text>
            )}
          </DashboardCard>
        </Col>
      </Row>

      <InviteMembersModal
        open={inviteOpen}
        workspaceId={id}
        onClose={() => setInviteOpen(false)}
        onInvited={() => {
          queryClient.invalidateQueries({ queryKey: ['workspace-invitations', id] });
          queryClient.invalidateQueries({ queryKey: ['workspace-members', id] });
        }}
      />
    </div>
  );
}
