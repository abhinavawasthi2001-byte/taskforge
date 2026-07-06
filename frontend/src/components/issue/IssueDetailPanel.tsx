'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Row, Col, Space, Button, Select, DatePicker, InputNumber, Divider, Typography, Flex, Popconfirm, Tag, Tooltip } from 'antd';
import { Copy, MoveRight, Archive, Trash2, ShieldAlert, Layers, CheckSquare, Clock, Eye } from 'lucide-react';
import dayjs from 'dayjs';

import { issueApi } from '@/services/issue.service';
import { useIssue } from '@/hooks/useIssues';
import { TimeTracker } from '@/components/issue/TimeTracker';
import { WatcherList } from '@/components/issue/WatcherList';
import { ChecklistComponent } from '@/components/issue/ChecklistComponent';
import { CommentThread } from '@/components/issue/CommentThread';
import { AttachmentGallery } from '@/components/issue/AttachmentGallery';
import { IssueRelationGraph } from '@/components/issue/IssueRelationGraph';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { messageHelper } from '@/components/ui/messageHelper';
import type { ProjectStatusItem, ProjectPriority, ProjectLabel, ProjectMember } from '@/types/project.types';
import type { Issue } from '@/types/issue.types';

interface IssueDetailPanelProps {
  issueId: string;
  currentUserId: string;
  currentUserUsername: string;
  statuses: ProjectStatusItem[];
  priorities: ProjectPriority[];
  labels: ProjectLabel[];
  members: ProjectMember[];
  projectIssues?: Issue[]; // For linking relationships
  onDeleteSuccess?: () => void;
  onMoveSuccess?: () => void;
}

export function IssueDetailPanel({
  issueId,
  currentUserId,
  currentUserUsername,
  statuses,
  priorities,
  labels,
  members,
  projectIssues = [],
  onDeleteSuccess,
  onMoveSuccess,
}: IssueDetailPanelProps) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useIssue(issueId);

  // Editing states
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState('');
  const [descHtml, setDescHtml] = useState('');

  // Mutations
  const updateMutation = useMutation({
    mutationFn: (values: Partial<Issue>) => issueApi.update(issueId, values),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      messageHelper.success('Issue updated');
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: () => issueApi.duplicate(issueId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      messageHelper.success('Issue duplicated successfully');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () => issueApi.archive(issueId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', issueId] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      messageHelper.success('Issue archived');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => issueApi.delete(issueId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      messageHelper.success('Issue deleted');
      if (onDeleteSuccess) onDeleteSuccess();
    },
  });

  if (isLoading || !data) {
    return <Typography.Text type="secondary">Loading issue details…</Typography.Text>;
  }

  const { issue, epicProgress } = data;

  const handleUpdateField = (field: keyof Issue, value: any) => {
    updateMutation.mutate({ [field]: value });
  };

  const handleSaveTitle = () => {
    if (titleValue.trim() && titleValue.trim() !== issue.title) {
      handleUpdateField('title', titleValue.trim());
    }
    setEditingTitle(false);
  };

  const handleSaveDesc = () => {
    if (descHtml !== issue.description) {
      handleUpdateField('description', descHtml);
    }
  };

  return (
    <div style={{ padding: '8px 4px' }}>
      <Row gutter={24}>
        {/* Main Details Area */}
        <Col xs={24} lg={16}>
          {/* Header ID/Type */}
          <Flex align="center" gap={8} style={{ marginBottom: 12 }}>
            <IssueTypeBadge type={issue.issueType} />
            <Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 600 }}>
              {issue.key}
            </Typography.Text>
            {issue.isArchived && <Tag color="warning">Archived</Tag>}
          </Flex>

          {/* Title Editor */}
          {editingTitle ? (
            <div style={{ marginBottom: 16 }}>
              <input
                type="text"
                value={titleValue}
                onChange={(e) => setTitleValue(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                autoFocus
                style={{
                  width: '100%',
                  fontSize: 22,
                  fontWeight: 600,
                  border: '1px solid var(--tf-color-primary, #1890ff)',
                  borderRadius: 4,
                  padding: '4px 8px',
                  background: 'var(--tf-bg-component, #fff)',
                  color: 'inherit',
                  outline: 'none',
                }}
              />
            </div>
          ) : (
            <Typography.Title
              level={3}
              onClick={() => {
                setTitleValue(issue.title);
                setEditingTitle(true);
              }}
              style={{
                cursor: 'pointer',
                margin: '0 0 16px 0',
                padding: '4px 0',
                borderRadius: 4,
                border: '1px solid transparent',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#d9d9d9')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'transparent')}
            >
              {issue.title}
            </Typography.Title>
          )}

          {/* Description rich text */}
          <div style={{ marginBottom: 24 }}>
            <Typography.Text strong style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
              Description
            </Typography.Text>
            <RichTextEditor
              value={issue.description}
              onChange={(val) => setDescHtml(val)}
            />
            {descHtml && descHtml !== issue.description && (
              <Button
                type="primary"
                size="small"
                style={{ marginTop: 8 }}
                onClick={handleSaveDesc}
              >
                Save Description
              </Button>
            )}
          </div>

          <Divider style={{ margin: '24px 0' }} />

          {/* Checklists */}
          <div style={{ marginBottom: 24 }}>
            <ChecklistComponent issueId={issue.id} />
          </div>

          <Divider style={{ margin: '24px 0' }} />

          {/* Relations Graph */}
          <div style={{ marginBottom: 24 }}>
            <IssueRelationGraph issue={issue} projectIssues={projectIssues} />
          </div>

          <Divider style={{ margin: '24px 0' }} />

          {/* Attachments Gallery */}
          <div style={{ marginBottom: 24 }}>
            <Typography.Text strong style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
              Attachments
            </Typography.Text>
            <AttachmentGallery issueId={issue.id} />
          </div>

          <Divider style={{ margin: '24px 0' }} />

          {/* Comments Thread */}
          <div>
            <CommentThread
              issueId={issue.id}
              currentUserId={currentUserId}
              currentUserUsername={currentUserUsername}
            />
          </div>
        </Col>

        {/* Sidebar Controls Area */}
        <Col xs={24} lg={8}>
          <div
            style={{
              padding: 16,
              background: 'var(--tf-bg-sidebar, #fafafa)',
              borderRadius: 8,
              border: '1px solid var(--tf-border-color, #e8e8e8)',
            }}
          >
            {/* Status Picker */}
            <div style={{ marginBottom: 12 }}>
              <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>
                Status
              </Typography.Text>
              <Select
                value={issue.statusId}
                onChange={(val) => handleUpdateField('statusId', val)}
                style={{ width: '100%' }}
              >
                {statuses.map((s) => (
                  <Select.Option key={s.id} value={s.id}>
                    {s.name}
                  </Select.Option>
                ))}
              </Select>
            </div>

            {/* Priority Picker */}
            <div style={{ marginBottom: 12 }}>
              <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>
                Priority
              </Typography.Text>
              <Select
                value={issue.priorityId}
                onChange={(val) => handleUpdateField('priorityId', val)}
                style={{ width: '100%' }}
              >
                {priorities.map((p) => (
                  <Select.Option key={p.id} value={p.id}>
                    {p.name}
                  </Select.Option>
                ))}
              </Select>
            </div>

            {/* Assignee Picker */}
            <div style={{ marginBottom: 12 }}>
              <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>
                Assignee
              </Typography.Text>
              <Select
                value={issue.assigneeId}
                onChange={(val) => handleUpdateField('assigneeId', val)}
                style={{ width: '100%' }}
                allowClear
                placeholder="Unassigned"
              >
                {members.map((m) => (
                  <Select.Option key={m.user.id} value={m.user.id}>
                    {m.user.firstName} {m.user.lastName}
                  </Select.Option>
                ))}
              </Select>
            </div>

            {/* Sprint Picker */}
            <div style={{ marginBottom: 12 }}>
              <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>
                Sprint
              </Typography.Text>
              <Select
                value={issue.sprintId || undefined}
                onChange={(val) => handleUpdateField('sprintId', val || null)}
                style={{ width: '100%' }}
                allowClear
                placeholder="No Sprint"
              >
                <Select.Option value="607f1f77bcf86cd799439011">Sprint 1</Select.Option>
                <Select.Option value="607f1f77bcf86cd799439012">Sprint 2</Select.Option>
                <Select.Option value="607f1f77bcf86cd799439013">Sprint 3</Select.Option>
              </Select>
            </div>

            {/* Story Points */}
            <div style={{ marginBottom: 12 }}>
              <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>
                Story Points
              </Typography.Text>
              <InputNumber
                value={issue.storyPoints}
                onChange={(val) => handleUpdateField('storyPoints', val)}
                style={{ width: '100%' }}
                min={0}
                placeholder="e.g. 5"
              />
            </div>

            {/* Due date picker */}
            <div style={{ marginBottom: 16 }}>
              <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>
                Due Date
              </Typography.Text>
              <DatePicker
                value={issue.dueDate ? dayjs(issue.dueDate) : null}
                onChange={(date) => handleUpdateField('dueDate', date ? date.toISOString() : null)}
                style={{ width: '100%' }}
              />
            </div>

            <Divider style={{ margin: '16px 0' }} />

            {/* Time Tracking Widget */}
            <div style={{ marginBottom: 16 }}>
              <TimeTracker issue={issue} currentUserId={currentUserId} />
            </div>

            <Divider style={{ margin: '16px 0' }} />

            {/* Watchers list widget */}
            <div style={{ marginBottom: 16 }}>
              <WatcherList issueId={issue.id} currentUserId={currentUserId} projectMembers={members} />
            </div>

            <Divider style={{ margin: '16px 0' }} />

            {/* Action buttons list */}
            <Flex vertical gap={6}>
              <Button
                icon={<Copy size={13} />}
                onClick={() => duplicateMutation.mutate()}
                style={{ justifyContent: 'flex-start' }}
              >
                Duplicate Issue
              </Button>
              {!issue.isArchived && (
                <Button
                  icon={<Archive size={13} />}
                  onClick={() => archiveMutation.mutate()}
                  style={{ justifyContent: 'flex-start' }}
                >
                  Archive Issue
                </Button>
              )}
              <Popconfirm title="Delete issue permanently?" onConfirm={() => deleteMutation.mutate()}>
                <Button
                  danger
                  icon={<Trash2 size={13} />}
                  style={{ justifyContent: 'flex-start', width: '100%' }}
                >
                  Delete Issue
                </Button>
              </Popconfirm>
            </Flex>
          </div>
        </Col>
      </Row>
    </div>
  );
}
