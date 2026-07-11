'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Col, Row, Typography } from 'antd';
import { Kanban, ListTodo, Settings, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { Loader } from '@/components/ui/Loader';
import { PageHeader } from '@/components/ui/PageHeader';
import { AddProjectMemberModal } from '@/components/project/AddProjectMemberModal';
import { FavoriteButton } from '@/components/project/FavoriteButton';
import { PinButton } from '@/components/project/PinButton';
import { ProjectActivityTimeline } from '@/components/project/ProjectActivityTimeline';
import { ProjectAvatar } from '@/components/project/ProjectAvatar';
import { ProjectHealthBadge } from '@/components/project/ProjectHealthBadge';
import { ProjectMemberCard } from '@/components/project/ProjectMemberCard';
import { ProjectVisibilityBadge } from '@/components/project/ProjectVisibilityBadge';
import { ProjectStatistics } from '@/components/project/ProjectStatistics';
import { ROUTES } from '@/constants/routes.constants';
import { useProjectContext } from '@/contexts/ProjectContext';
import { useProjectDashboard } from '@/hooks/useProjectDashboard';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useRecordRecentItem } from '@/hooks/useRecordRecentItem';
import { messageHelper } from '@/components/ui/messageHelper';
import { projectApi } from '@/services/project.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

export default function ProjectDashboardPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const queryClient = useQueryClient();
  const { switchProject } = useProjectContext();
  useRecordRecentItem(workspaceId, 'project', projectId);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false);
  const [isTogglingPin, setIsTogglingPin] = useState(false);

  const { data: dashboard, isLoading } = useProjectDashboard(projectId);
  const { data: membersPage } = useProjectMembers(projectId, { limit: 100 });

  useEffect(() => {
    switchProject(projectId);
  }, [projectId, switchProject]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['project-dashboard', projectId] });
    queryClient.invalidateQueries({ queryKey: ['project-members', projectId] });
    queryClient.invalidateQueries({ queryKey: ['projects', 'selector', workspaceId] });
  };

  const handleToggleFavorite = async () => {
    setIsTogglingFavorite(true);
    try {
      await projectApi.toggleFavorite(projectId);
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsTogglingFavorite(false);
    }
  };

  const handleTogglePin = async () => {
    setIsTogglingPin(true);
    try {
      await projectApi.togglePin(projectId);
      invalidate();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsTogglingPin(false);
    }
  };

  if (isLoading || !dashboard) {
    return <Loader fullScreen description="Loading project…" />;
  }

  const { project } = dashboard;
  const canInvite = project.myPermissions.includes('member:manage');
  const canManage = project.myPermissions.includes('settings:manage');

  return (
    <div>
      <PageHeader
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ProjectAvatar project={project} size={32} />
            {project.name}
          </div>
        }
        subtitle={project.description || 'No description'}
        extra={
          <>
            <FavoriteButton
              isFavorite={project.isFavorite}
              onToggle={handleToggleFavorite}
              loading={isTogglingFavorite}
            />
            <PinButton
              isPinned={project.isPinned}
              onToggle={handleTogglePin}
              loading={isTogglingPin}
            />
            <Link href={ROUTES.projectIssues(workspaceId, projectId)}>
              <Button icon={<ListTodo size={14} />}>Issues</Button>
            </Link>
            <Link href={ROUTES.projectBoards(workspaceId, projectId)}>
              <Button icon={<Kanban size={14} />}>Boards</Button>
            </Link>
            {canInvite && (
              <Button icon={<UserPlus size={14} />} onClick={() => setInviteOpen(true)}>
                Add member
              </Button>
            )}
            {canManage && (
              <Link href={ROUTES.projectSettings(workspaceId, projectId)}>
                <Button icon={<Settings size={14} />}>Settings</Button>
              </Link>
            )}
          </>
        }
      />

      <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
        <ProjectVisibilityBadge visibility={project.visibility} />
        <ProjectHealthBadge health={dashboard.health} />
      </div>

      <div style={{ marginBottom: 24 }}>
        <ProjectStatistics statistics={dashboard.statistics} />
      </div>

      <Row gutter={16}>
        <Col xs={24} lg={14}>
          <DashboardCard title="Recent Activity">
            <ProjectActivityTimeline activity={dashboard.recentActivity} />
          </DashboardCard>
        </Col>
        <Col xs={24} lg={10}>
          <DashboardCard
            title="Members"
            extra={
              <Link href={ROUTES.projectMembers(workspaceId, projectId)}>
                <Typography.Link style={{ fontSize: 13 }}>View all</Typography.Link>
              </Link>
            }
          >
            {dashboard.recentMembers.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {dashboard.recentMembers.map((member) => (
                  <ProjectMemberCard key={member.id} user={member.user} />
                ))}
              </div>
            ) : (
              <Typography.Text type="secondary">No members yet</Typography.Text>
            )}
          </DashboardCard>
        </Col>
      </Row>

      <AddProjectMemberModal
        open={inviteOpen}
        projectId={projectId}
        workspaceId={workspaceId}
        existingUserIds={(membersPage?.items ?? []).map((member) => member.user.id)}
        onClose={() => setInviteOpen(false)}
        onAdded={invalidate}
      />
    </div>
  );
}
