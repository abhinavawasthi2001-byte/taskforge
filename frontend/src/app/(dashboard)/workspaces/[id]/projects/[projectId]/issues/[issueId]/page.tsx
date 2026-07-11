'use client';

import { Col, Flex, Row } from 'antd';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { confirmModal } from '@/components/ui/Modal';
import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { Tabs } from '@/components/ui/Tabs';
import { RichTextContent } from '@/components/richtext/RichTextContent';
import {
  AttachmentPanel,
  ChecklistPanel,
  CommentThread,
  IssueActivityTimeline,
  IssueDetailHeader,
  IssueHistoryTimeline,
  IssueSidebarFields,
  RelationsPanel,
  SubtasksPanel,
  WatchersPanel,
} from '@/components/issue';
import { TimeTrackingPanel } from '@/components/issue/TimeTrackingPanel';
import { ROUTES } from '@/constants/routes.constants';
import { useIssue } from '@/hooks/useIssue';
import { useIssueKeyboardShortcuts } from '@/hooks/useIssueKeyboardShortcuts';
import { useIssueRealtime } from '@/hooks/useIssueRealtime';
import { useProject } from '@/hooks/useProject';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { useRecordRecentItem } from '@/hooks/useRecordRecentItem';
import { issueApi } from '@/services/issue.service';

export default function IssueDetailPage() {
  const {
    id: workspaceId,
    projectId,
    issueId,
  } = useParams<{
    id: string;
    projectId: string;
    issueId: string;
  }>();
  const router = useRouter();

  const { data: issue, refetch } = useIssue(issueId);
  const { data: project } = useProject(projectId);
  const { statuses, priorities, labels } = useProjectTaxonomy(projectId);
  const { data: membersPage } = useProjectMembers(projectId, { limit: 100 });
  const { typingUserIds, setTyping } = useIssueRealtime(issueId);
  useRecordRecentItem(workspaceId, 'issue', issueId);

  useEffect(() => {
    document.title = issue ? `${issue.key} · ${issue.title}` : 'Issue';
  }, [issue]);

  useIssueKeyboardShortcuts({
    onEdit: () => document.getElementById('issue-title-heading')?.click(),
    onAssign: () => document.getElementById('issue-assignee-field')?.focus(),
    onDuplicate: () => {
      issueApi.duplicate(issueId, {}).then((duplicated) => {
        messageHelper.success(`${duplicated.key} created`);
        router.push(ROUTES.issueDetail(workspaceId, duplicated.projectId, duplicated.id));
      });
    },
    onDelete: () => {
      confirmModal({
        title: 'Delete this issue permanently?',
        okText: 'Delete',
        okButtonProps: { danger: true },
        onOk: () =>
          issueApi.remove(issueId).then(() => {
            router.push(ROUTES.projectIssues(workspaceId, projectId));
          }),
      });
    },
  });

  if (!issue || !project) {
    return <Loader />;
  }

  const canEdit = project.myPermissions.includes('issue:edit');
  const canDelete = project.myPermissions.includes('issue:delete');
  const members = membersPage?.items.map((member) => member.user) ?? [];

  const tabItems = [
    {
      key: 'comments',
      label: `Comments (${issue.commentCount})`,
      children: (
        <CommentThread issueId={issueId} mentionCandidates={members} onTypingChange={setTyping} />
      ),
    },
    {
      key: 'checklist',
      label: 'Checklist',
      children: <ChecklistPanel issueId={issueId} />,
    },
    {
      key: 'subtasks',
      label: `Sub-tasks (${issue.subtaskCount})`,
      children: (
        <SubtasksPanel parentIssueId={issueId} projectId={projectId} workspaceId={workspaceId} />
      ),
    },
    {
      key: 'attachments',
      label: `Attachments (${issue.attachmentCount})`,
      children: <AttachmentPanel issueId={issueId} />,
    },
    {
      key: 'relations',
      label: 'Relations',
      children: (
        <RelationsPanel issueId={issueId} workspaceId={workspaceId} projectId={projectId} />
      ),
    },
    {
      key: 'activity',
      label: 'Activity',
      children: <IssueActivityTimeline issueId={issueId} />,
    },
    {
      key: 'history',
      label: 'History',
      children: <IssueHistoryTimeline issueId={issueId} />,
    },
  ];

  return (
    <div>
      <Link href={ROUTES.projectIssues(workspaceId, projectId)} style={{ fontSize: 13 }}>
        ← Back to issues
      </Link>

      <Row gutter={24} style={{ marginTop: 12 }}>
        <Col xs={24} lg={17}>
          <DashboardCard>
            <IssueDetailHeader
              issue={issue}
              workspaceId={workspaceId}
              canEdit={canEdit}
              canDelete={canDelete}
              onChanged={() => refetch()}
              onDeleted={() => router.push(ROUTES.projectIssues(workspaceId, projectId))}
            />

            <Flex vertical gap={8} style={{ marginTop: 20 }}>
              <RichTextContent doc={issue.description} />
            </Flex>

            {typingUserIds.length > 0 && (
              <Flex style={{ marginTop: 8 }}>
                <span
                  style={{
                    fontSize: 12,
                    color: 'var(--tf-color-text-tertiary)',
                    fontStyle: 'italic',
                  }}
                >
                  Someone is typing…
                </span>
              </Flex>
            )}

            <Tabs items={tabItems} style={{ marginTop: 20 }} />
          </DashboardCard>
        </Col>

        <Col xs={24} lg={7}>
          <Flex vertical gap={16}>
            <DashboardCard title="Details">
              <IssueSidebarFields
                issue={issue}
                projectId={projectId}
                statuses={statuses}
                priorities={priorities}
                labels={labels}
                canEdit={canEdit}
                onChanged={() => refetch()}
              />
            </DashboardCard>
            <DashboardCard title="Time Tracking">
              <TimeTrackingPanel
                issueId={issueId}
                originalEstimateMinutes={issue.originalEstimateMinutes}
                remainingEstimateMinutes={issue.remainingEstimateMinutes}
                loggedMinutes={issue.loggedMinutes}
                onLogged={() => refetch()}
              />
            </DashboardCard>
            <DashboardCard title="Watchers">
              <WatchersPanel issueId={issueId} />
            </DashboardCard>
          </Flex>
        </Col>
      </Row>
    </div>
  );
}
