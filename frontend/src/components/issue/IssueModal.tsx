'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Modal } from 'antd';

import { IssueDetailPanel } from '@/components/issue/IssueDetailPanel';
import { IssueForm } from '@/components/issue/IssueForm';
import type { ProjectStatusItem, ProjectPriority, ProjectLabel, ProjectMember } from '@/types/project.types';
import type { Issue } from '@/types/issue.types';

interface IssueModalProps {
  open: boolean;
  onCancel: () => void;
  mode: 'create' | 'view';
  issueId?: string | null;
  initialValues?: Partial<Issue>;
  onSubmitCreate?: (values: any) => void;
  loading?: boolean;
  currentUserId: string;
  currentUserUsername: string;
  statuses: ProjectStatusItem[];
  priorities: ProjectPriority[];
  labels: ProjectLabel[];
  members: ProjectMember[];
  projectIssues?: Issue[];
  epics?: Issue[];
}

export function IssueModal({
  open,
  onCancel,
  mode,
  issueId,
  initialValues,
  onSubmitCreate,
  loading = false,
  currentUserId,
  currentUserUsername,
  statuses,
  priorities,
  labels,
  members,
  projectIssues = [],
  epics = [],
}: IssueModalProps) {
  return (
    <Modal
      title={mode === 'create' ? 'Create New Issue' : 'Issue Details'}
      open={open}
      footer={null}
      onCancel={onCancel}
      width={mode === 'create' ? 680 : 880}
      destroyOnClose
      bodyStyle={{ padding: '8px 12px' }}
    >
      {mode === 'create' && onSubmitCreate ? (
        <IssueForm
          initialValues={initialValues}
          onSubmit={onSubmitCreate}
          loading={loading}
          statuses={statuses}
          priorities={priorities}
          labels={labels}
          members={members}
          epics={epics}
          onCancel={onCancel}
        />
      ) : mode === 'view' && issueId ? (
        <IssueDetailPanel
          issueId={issueId}
          currentUserId={currentUserId}
          currentUserUsername={currentUserUsername}
          statuses={statuses}
          priorities={priorities}
          labels={labels}
          members={members}
          projectIssues={projectIssues}
          onDeleteSuccess={onCancel}
        />
      ) : null}
    </Modal>
  );
}
