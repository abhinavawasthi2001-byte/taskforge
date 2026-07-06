'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { List, Checkbox, Button, Input, Progress, Space, Popconfirm, Typography } from 'antd';
import { Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

import { issueApi } from '@/services/issue.service';
import { useIssueChecklist } from '@/hooks/useIssues';
import { messageHelper } from '@/components/ui/messageHelper';

interface ChecklistComponentProps {
  issueId: string;
  editable?: boolean;
}

export function ChecklistComponent({ issueId, editable = true }: ChecklistComponentProps) {
  const queryClient = useQueryClient();
  const { data: items = [], isLoading } = useIssueChecklist(issueId);
  const [newTitle, setNewTitle] = useState('');
  const [addingToParentId, setAddingToParentId] = useState<string | null>(null);
  const [replyTitle, setReplyTitle] = useState('');

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: { title: string; parentId?: string | null }) =>
      issueApi.createChecklistItem(issueId, payload.title, 0, payload.parentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-checklist', issueId] });
      setNewTitle('');
      setReplyTitle('');
      setAddingToParentId(null);
      messageHelper.success('Checklist item added');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { id: string; updates: { title?: string; isCompleted?: boolean } }) =>
      issueApi.updateChecklistItem(payload.id, payload.updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-checklist', issueId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => issueApi.deleteChecklistItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-checklist', issueId] });
      messageHelper.success('Item removed');
    },
  });

  if (isLoading) {
    return <Typography.Text type="secondary">Loading checklist…</Typography.Text>;
  }

  // Split root items and child items
  const rootItems = items.filter((x) => !x.parentId);
  const childItemsByParent = items.reduce(
    (acc, x) => {
      if (x.parentId) {
        acc[x.parentId] = acc[x.parentId] || [];
        acc[x.parentId].push(x);
      }
      return acc;
    },
    {} as Record<string, typeof items>,
  );

  // Calculate progress
  const total = items.length;
  const completed = items.filter((x) => x.isCompleted).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  const handleAddRoot = () => {
    if (!newTitle.trim()) return;
    createMutation.mutate({ title: newTitle.trim() });
  };

  const handleAddChild = (parentId: string) => {
    if (!replyTitle.trim()) return;
    createMutation.mutate({ title: replyTitle.trim(), parentId });
  };

  const toggleComplete = (id: string, currentVal: boolean) => {
    if (!editable) return;
    updateMutation.mutate({ id, updates: { isCompleted: !currentVal } });
  };

  const renderItem = (item: typeof items[number], isChild = false) => {
    const children = childItemsByParent[item.id] || [];

    return (
      <div key={item.id} style={{ marginLeft: isChild ? 24 : 0, marginBottom: 8 }}>
        <FlexAlignBetween>
          <Checkbox
            checked={item.isCompleted}
            onChange={() => toggleComplete(item.id, item.isCompleted)}
            disabled={!editable}
            style={{
              textDecoration: item.isCompleted ? 'line-through' : 'none',
              color: item.isCompleted ? 'var(--tf-text-secondary, #8c8c8c)' : 'inherit',
            }}
          >
            {item.title}
          </Checkbox>

          {editable && (
            <Space size={4}>
              {!isChild && (
                <Button
                  type="text"
                  size="small"
                  onClick={() => setAddingToParentId(addingToParentId === item.id ? null : item.id)}
                  style={{ fontSize: 11 }}
                >
                  Subtask
                </Button>
              )}
              <Popconfirm title="Delete item?" onConfirm={() => deleteMutation.mutate(item.id)}>
                <Button type="text" danger size="small" icon={<Trash2 size={12} />} />
              </Popconfirm>
            </Space>
          )}
        </FlexAlignBetween>

        {/* Add Child Form */}
        {addingToParentId === item.id && (
          <div style={{ marginLeft: 24, marginTop: 4, display: 'flex', gap: 6 }}>
            <Input
              size="small"
              placeholder="Add nested subtask…"
              value={replyTitle}
              onChange={(e) => setReplyTitle(e.target.value)}
              onPressEnter={() => handleAddChild(item.id)}
            />
            <Button size="small" type="primary" onClick={() => handleAddChild(item.id)}>
              Add
            </Button>
          </div>
        )}

        {/* Render Children */}
        {children.map((child) => renderItem(child, true))}
      </div>
    );
  };

  return (
    <div>
      {/* Progress */}
      {total > 0 && (
        <div style={{ marginBottom: 12 }}>
          <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 4 }}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Checklist Progress
            </Typography.Text>
            <Typography.Text strong style={{ fontSize: 12 }}>
              {completed}/{total} ({percent}%)
            </Typography.Text>
          </Space>
          <Progress percent={percent} strokeColor="var(--tf-color-primary, #1890ff)" showInfo={false} size="small" />
        </div>
      )}

      {/* List */}
      <div style={{ maxHeight: 300, overflowY: 'auto', marginBottom: editable ? 12 : 0 }}>
        {rootItems.length > 0 ? (
          rootItems.map((item) => renderItem(item))
        ) : (
          <Typography.Text type="secondary" style={{ fontSize: 13, display: 'block', padding: '8px 0' }}>
            No checklist items added yet.
          </Typography.Text>
        )}
      </div>

      {/* Add New Root Checklist Item Form */}
      {editable && (
        <div style={{ display: 'flex', gap: 8 }}>
          <Input
            placeholder="Add checklist item…"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onPressEnter={handleAddRoot}
          />
          <Button type="primary" icon={<Plus size={14} />} onClick={handleAddRoot}>
            Add
          </Button>
        </div>
      )}
    </div>
  );
}

// Simple flex helper
function FlexAlignBetween({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
      {children}
    </div>
  );
}
