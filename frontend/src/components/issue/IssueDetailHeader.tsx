'use client';

import { Flex, Typography, type MenuProps } from 'antd';
import {
  Archive,
  ArchiveRestore,
  Copy,
  FolderInput,
  GitMerge,
  MoreHorizontal,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Dropdown } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import { confirmModal, Modal } from '@/components/ui/Modal';
import { messageHelper } from '@/components/ui/messageHelper';
import { Select } from '@/components/ui/Select';
import { IssuePickerSelect } from '@/components/issue/IssuePickerSelect';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { ROUTES } from '@/constants/routes.constants';
import { issueApi } from '@/services/issue.service';
import type { Issue } from '@/types/issue.types';
import { ISSUE_TYPES } from '@/types/project.types';

interface IssueDetailHeaderProps {
  issue: Issue;
  workspaceId: string;
  canEdit: boolean;
  canDelete: boolean;
  onChanged: () => void;
  onDeleted: () => void;
}

type ActionModal = 'move' | 'convert' | 'merge' | null;

export function IssueDetailHeader({
  issue,
  workspaceId,
  canEdit,
  canDelete,
  onChanged,
  onDeleted,
}: IssueDetailHeaderProps) {
  const router = useRouter();
  const [title, setTitle] = useState(issue.title);
  const [editingTitle, setEditingTitle] = useState(false);
  const [activeModal, setActiveModal] = useState<ActionModal>(null);
  const [targetProjectId, setTargetProjectId] = useState<string | undefined>();
  const [convertType, setConvertType] = useState(issue.type);
  const [targetIssueId, setTargetIssueId] = useState<string | undefined>();
  const [actionLoading, setActionLoading] = useState(false);

  const saveTitle = async () => {
    setEditingTitle(false);
    if (title.trim() && title !== issue.title) {
      await issueApi.update(issue.id, { title: title.trim() });
      onChanged();
    } else {
      setTitle(issue.title);
    }
  };

  /** Modal `onOk` handlers pass `closeModalOnSuccess` so the modal only dismisses once the request actually succeeds — `confirmLoading` (below) covers the in-flight spinner on the OK button. */
  const runAction = async (
    action: () => Promise<unknown>,
    successMessage: string,
    options?: { closeModalOnSuccess?: boolean },
  ) => {
    setActionLoading(true);
    try {
      await action();
      messageHelper.success(successMessage);
      onChanged();
      if (options?.closeModalOnSuccess) {
        setActiveModal(null);
      }
    } catch {
      messageHelper.error('Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const menuItems: MenuProps['items'] = [
    {
      key: 'duplicate',
      icon: <Copy size={14} />,
      label: 'Duplicate',
      onClick: () => runAction(() => issueApi.duplicate(issue.id, {}), 'Issue duplicated'),
    },
    {
      key: 'clone',
      icon: <Copy size={14} />,
      label: 'Clone',
      onClick: () => runAction(() => issueApi.clone(issue.id, {}), 'Issue cloned'),
    },
    {
      key: 'move',
      icon: <FolderInput size={14} />,
      label: 'Move to project…',
      onClick: () => setActiveModal('move'),
    },
    {
      key: 'convert',
      icon: <RefreshCw size={14} />,
      label: 'Convert issue type…',
      onClick: () => setActiveModal('convert'),
    },
    {
      key: 'merge',
      icon: <GitMerge size={14} />,
      label: 'Merge into…',
      onClick: () => setActiveModal('merge'),
    },
    { type: 'divider' },
    issue.isArchived
      ? {
          key: 'restore',
          icon: <ArchiveRestore size={14} />,
          label: 'Restore',
          onClick: () => runAction(() => issueApi.restore(issue.id), 'Issue restored'),
        }
      : {
          key: 'archive',
          icon: <Archive size={14} />,
          label: 'Archive',
          onClick: () => runAction(() => issueApi.archive(issue.id), 'Issue archived'),
        },
  ];

  if (canDelete) {
    menuItems.push(
      { type: 'divider' },
      {
        key: 'delete',
        danger: true,
        icon: <Trash2 size={14} />,
        label: 'Delete',
        onClick: () => {
          confirmModal({
            title: 'Delete this issue permanently?',
            content: 'This cannot be undone — comments, attachments, and history are all removed.',
            okText: 'Delete',
            okButtonProps: { danger: true },
            onOk: () =>
              runAction(async () => {
                await issueApi.remove(issue.id);
                onDeleted();
              }, 'Issue deleted'),
          });
        },
      },
    );
  }

  return (
    <Flex vertical gap={10}>
      <Flex align="center" gap={10}>
        <IssueTypeBadge type={issue.type} />
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {issue.key}
        </Typography.Text>
        {issue.isMerged && (
          <Typography.Text type="warning" style={{ fontSize: 12 }}>
            Merged
          </Typography.Text>
        )}
        {issue.isArchived && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Archived
          </Typography.Text>
        )}
        <div style={{ flex: 1 }} />

        {canEdit && !issue.isMerged && (
          <Dropdown menu={{ items: menuItems }} trigger={['click']}>
            <IconButton icon={<MoreHorizontal size={16} />} />
          </Dropdown>
        )}
      </Flex>

      {editingTitle && canEdit ? (
        <input
          autoFocus
          // Select the existing text on focus — without this, the cursor lands at the end (default
          // browser behavior for an autofocused input with a value) and typing just appends to the
          // old title instead of replacing it.
          onFocus={(event) => event.target.select()}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={saveTitle}
          onKeyDown={(event) => {
            if (event.key === 'Enter') saveTitle();
            if (event.key === 'Escape') {
              setTitle(issue.title);
              setEditingTitle(false);
            }
          }}
          style={{
            fontSize: 22,
            fontWeight: 600,
            border: 'none',
            borderBottom: '2px solid var(--tf-color-primary)',
            outline: 'none',
            background: 'transparent',
            width: '100%',
            color: 'var(--tf-color-text-primary)',
          }}
        />
      ) : (
        <Typography.Title
          id="issue-title-heading"
          level={3}
          style={{ margin: 0, cursor: canEdit ? 'text' : 'default' }}
          onClick={() => canEdit && setEditingTitle(true)}
        >
          {issue.title}
        </Typography.Title>
      )}

      <Modal
        title="Move issue to another project"
        open={activeModal === 'move'}
        onCancel={() => setActiveModal(null)}
        confirmLoading={actionLoading}
        onOk={() =>
          targetProjectId &&
          runAction(
            async () => {
              const moved = await issueApi.move(issue.id, targetProjectId);
              router.push(ROUTES.issueDetail(workspaceId, moved.projectId, moved.id));
            },
            'Issue moved',
            { closeModalOnSuccess: true },
          )
        }
        okButtonProps={{ disabled: !targetProjectId }}
      >
        <Typography.Paragraph type="secondary" style={{ fontSize: 12.5 }}>
          Moving resets status, priority, and labels to the destination project&apos;s defaults.
        </Typography.Paragraph>
        <IssuePickerSelect
          workspaceId={workspaceId}
          value={targetProjectId}
          onChange={(_id, targetIssue) => setTargetProjectId(targetIssue.projectId)}
          placeholder="Search for any issue in the destination project…"
        />
      </Modal>

      <Modal
        title="Convert issue type"
        open={activeModal === 'convert'}
        onCancel={() => setActiveModal(null)}
        confirmLoading={actionLoading}
        onOk={() =>
          runAction(
            () => issueApi.convertType(issue.id, convertType),
            'Issue type converted',
            { closeModalOnSuccess: true },
          )
        }
      >
        <Select
          value={convertType}
          onChange={setConvertType}
          style={{ width: '100%' }}
          options={ISSUE_TYPES.map((value) => ({ value, label: value.replaceAll('_', ' ') }))}
        />
      </Modal>

      <Modal
        title="Merge into another issue"
        open={activeModal === 'merge'}
        onCancel={() => setActiveModal(null)}
        confirmLoading={actionLoading}
        onOk={() =>
          targetIssueId &&
          runAction(
            async () => {
              await issueApi.merge(issue.id, targetIssueId);
              router.push(ROUTES.issueDetail(workspaceId, issue.projectId, targetIssueId));
            },
            'Issue merged',
            { closeModalOnSuccess: true },
          )
        }
        okButtonProps={{ disabled: !targetIssueId }}
      >
        <IssuePickerSelect
          workspaceId={workspaceId}
          projectId={issue.projectId}
          excludeIssueId={issue.id}
          value={targetIssueId}
          onChange={setTargetIssueId}
        />
      </Modal>
    </Flex>
  );
}
