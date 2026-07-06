'use client';

import { Drawer } from 'antd';

import { IssueDetailPanel } from '@/components/issue/IssueDetailPanel';
import type { ProjectStatusItem, ProjectPriority, ProjectLabel, ProjectMember } from '@/types/project.types';
import type { Issue } from '@/types/issue.types';

interface IssueDrawerProps {
  issueId: string | null;
  open: boolean;
  onClose: () => void;
  currentUserId: string;
  currentUserUsername: string;
  statuses: ProjectStatusItem[];
  priorities: ProjectPriority[];
  labels: ProjectLabel[];
  members: ProjectMember[];
  projectIssues?: Issue[];
}

export function IssueDrawer({
  issueId,
  open,
  onClose,
  currentUserId,
  currentUserUsername,
  statuses,
  priorities,
  labels,
  members,
  projectIssues = [],
}: IssueDrawerProps) {
  return (
    <Drawer
      title="Issue Details"
      placement="right"
      width={780}
      onClose={onClose}
      open={open}
      bodyStyle={{ padding: '16px 24px' }}
      destroyOnClose
    >
      {issueId && (
        <IssueDetailPanel
          issueId={issueId}
          currentUserId={currentUserId}
          currentUserUsername={currentUserUsername}
          statuses={statuses}
          priorities={priorities}
          labels={labels}
          members={members}
          projectIssues={projectIssues}
          onDeleteSuccess={onClose}
        />
      )}
    </Drawer>
  );
}
