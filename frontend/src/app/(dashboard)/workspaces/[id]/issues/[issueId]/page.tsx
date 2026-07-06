'use client';

import { useParams, useRouter } from 'next/navigation';
import { Button, Space, Typography, Card, Breadcrumb } from 'antd';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { IssueDetailPanel } from '@/components/issue/IssueDetailPanel';
import { useProjectStatuses } from '@/hooks/useProjectStatuses';
import { useProjectPriorities } from '@/hooks/useProjectPriorities';
import { useProjectLabels } from '@/hooks/useProjectLabels';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useIssue } from '@/hooks/useIssues';
import { useMe } from '@/hooks/useMe';
import { ROUTES } from '@/constants/routes.constants';

export default function FullScreenIssueDetailPage() {
  const { id: workspaceId, issueId } = useParams<{ id: string; issueId: string }>();
  const router = useRouter();

  // Queries
  const { data: user } = useMe();
  const { data: issueData, isLoading: loadingIssue } = useIssue(issueId);

  const issue = issueData?.issue;
  const projectId = issue?.projectId || '';

  // Project context queries
  const { data: statuses = [], isLoading: loadingStatuses } = useProjectStatuses(projectId);
  const { data: priorities = [], isLoading: loadingPriorities } = useProjectPriorities(projectId);
  const { data: labels = [], isLoading: loadingLabels } = useProjectLabels(projectId);
  const { data: membersPage, isLoading: loadingMembers } = useProjectMembers(projectId, { limit: 100 });

  const projectMembers = membersPage?.items || [];

  if (loadingIssue || loadingStatuses || loadingPriorities || loadingLabels || loadingMembers) {
    return <Loader fullScreen description="Loading issue details panel…" />;
  }

  if (!issue) {
    return (
      <Card style={{ textAlign: 'center', padding: '40px 0' }}>
        <Typography.Title level={4}>Issue Not Found</Typography.Title>
        <Typography.Paragraph type="secondary">
          The issue could not be found or you do not have permission to view it.
        </Typography.Paragraph>
        <Button type="primary" onClick={() => router.back()}>
          Go Back
        </Button>
      </Card>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Breadcrumb
          items={[
            { title: <Link href={ROUTES.workspaceDashboard(workspaceId)}>Workspace</Link> },
            { title: <Link href={`/workspaces/${workspaceId}/issues`}>Issues</Link> },
            { title: issue.key },
          ]}
        />
      </div>

      <PageHeader
        title={`Standalone View: ${issue.key}`}
        subtitle="Full audit feed, checklists, time stops, and relationships configuration"
        extra={
          <Button icon={<ArrowLeft size={14} />} onClick={() => router.back()}>
            Back
          </Button>
        }
      />

      <Card>
        <IssueDetailPanel
          issueId={issueId}
          currentUserId={user?.id || ''}
          currentUserUsername={user?.username || ''}
          statuses={statuses}
          priorities={priorities}
          labels={labels}
          members={projectMembers}
          onDeleteSuccess={() => router.push(`/workspaces/${workspaceId}/issues`)}
        />
      </Card>
    </div>
  );
}
