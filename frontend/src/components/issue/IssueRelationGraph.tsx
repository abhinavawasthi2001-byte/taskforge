'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Select, Button, Space, Typography, List, Flex, Tag, Popconfirm, Tooltip } from 'antd';
import { GitBranch, Link as LinkIcon, Plus, Trash2, ShieldAlert } from 'lucide-react';

import { issueApi } from '@/services/issue.service';
import { messageHelper } from '@/components/ui/messageHelper';
import type { Issue } from '@/types/issue.types';

interface IssueRelationGraphProps {
  issue: Issue;
  projectIssues?: Issue[];
  editable?: boolean;
}

const RELATION_LABELS: Record<string, { label: string; color: string }> = {
  blocks: { label: 'Blocks', color: 'red' },
  blocked_by: { label: 'Blocked By', color: 'volcano' },
  duplicate: { label: 'Duplicate', color: 'orange' },
  related: { label: 'Related to', color: 'blue' },
  depends_on: { label: 'Depends on', color: 'purple' },
  relates_to: { label: 'Relates to', color: 'cyan' },
};

export function IssueRelationGraph({ issue, projectIssues = [], editable = true }: IssueRelationGraphProps) {
  const queryClient = useQueryClient();
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [relationType, setRelationType] = useState<string>('related');

  // Load relations list from backend
  const { data: relations = [], isLoading } = useQuery<any[]>({
    queryKey: ['issue-relations', issue.id],
    queryFn: async () => {
      const data = await issueApi.listRelations(issue.id);
      return data;
    },
  });

  // Add relation mutation
  const addRelationMutation = useMutation({
    mutationFn: (payload: { relatedIssueId: string; type: string }) =>
      issueApi.createRelation(issue.id, payload.relatedIssueId, payload.type),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-relations', issue.id] });
      setSelectedIssueId(null);
      messageHelper.success('Relationship link created');
    },
    onError: () => {
      messageHelper.error('Failed to link issues');
    },
  });

  const deleteRelationMutation = useMutation({
    mutationFn: (payload: { relatedIssueId: string; type: string }) =>
      issueApi.deleteRelation(issue.id, payload.relatedIssueId, payload.type),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-relations', issue.id] });
      messageHelper.success('Link removed');
    },
  });

  const handleAddRelation = () => {
    if (!selectedIssueId) return;
    addRelationMutation.mutate({ relatedIssueId: selectedIssueId, type: relationType });
  };

  // Filter out current issue and already related issues
  const relationIssueIds = relations.map((r: any) =>
    r.issueId === issue.id ? r.relatedIssueId : r.issueId,
  );
  const linkableIssues = projectIssues.filter(
    (i) => i.id !== issue.id && !relationIssueIds.includes(i.id),
  );

  return (
    <div>
      <Flex align="center" justify="space-between" style={{ marginBottom: 12 }}>
        <Space>
          <GitBranch size={16} style={{ color: 'var(--tf-text-secondary, #8c8c8c)' }} />
          <Typography.Text strong>Relationships & Links ({relations.length})</Typography.Text>
        </Space>
      </Flex>

      {/* Add new link form */}
      {editable && linkableIssues.length > 0 && (
        <Flex gap={8} style={{ marginBottom: 12 }}>
          <Select
            placeholder="Select issue to link…"
            style={{ flex: 1 }}
            value={selectedIssueId}
            onChange={(v) => setSelectedIssueId(v)}
            options={linkableIssues.map((i) => ({
              value: i.id,
              label: `[${i.key}] ${i.title}`,
            }))}
          />
          <Select
            value={relationType}
            onChange={(v) => setRelationType(v)}
            style={{ width: 130 }}
            options={Object.entries(RELATION_LABELS).map(([val, item]) => ({
              value: val,
              label: item.label,
            }))}
          />
          <Button
            type="primary"
            icon={<Plus size={14} />}
            onClick={handleAddRelation}
            disabled={!selectedIssueId}
          >
            Link
          </Button>
        </Flex>
      )}

      {/* Relations list */}
      <List
        size="small"
        loading={isLoading}
        dataSource={relations}
        renderItem={(item: any) => {
          const isSource = item.issueId.id === issue.id || item.issueId === issue.id;
          const otherIssue = isSource ? item.relatedIssueId : item.issueId;
          const labelConfig = RELATION_LABELS[item.type] || { label: item.type, color: 'default' };
          const isBlocker = item.type === 'blocks' && !isSource;

          return (
            <List.Item
              actions={
                editable
                  ? [
                      <Popconfirm
                        key="delete"
                        title="Remove link?"
                        onConfirm={() =>
                          deleteRelationMutation.mutate({
                            relatedIssueId: (otherIssue as any).id || otherIssue.toString(),
                            type: item.type,
                          })
                        }
                      >
                        <Button type="text" danger size="small" icon={<Trash2 size={12} />} />
                      </Popconfirm>,
                    ]
                  : []
              }
            >
              <Flex align="center" justify="space-between" style={{ width: '100%' }}>
                <Space>
                  <LinkIcon size={12} style={{ color: '#8c8c8c' }} />
                  <Tag color={labelConfig.color} style={{ fontSize: 11 }}>
                    {isSource ? labelConfig.label : `Inverse: ${labelConfig.label}`}
                  </Tag>
                  <Typography.Text strong style={{ fontSize: 13 }}>
                    {(otherIssue as any).key}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {(otherIssue as any).title}
                  </Typography.Text>
                  {isBlocker && (
                    <Tooltip title="This issue blocks completion!">
                      <ShieldAlert size={12} style={{ color: 'red' }} />
                    </Tooltip>
                  )}
                </Space>
              </Flex>
            </List.Item>
          );
        }}
      />

      {relations.length === 0 && (
        <Typography.Text type="secondary" style={{ fontStyle: 'italic', display: 'block', padding: '12px 0' }}>
          No relationships linked yet.
        </Typography.Text>
      )}
    </div>
  );
}

export interface IssueRelationExtended {
  id: string;
  issueId: any;
  relatedIssueId: any;
  type: string;
  createdAt: string;
}
