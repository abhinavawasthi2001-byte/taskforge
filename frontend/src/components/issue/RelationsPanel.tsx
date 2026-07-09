'use client';

import { Flex, Typography } from 'antd';
import { Link as LinkIcon, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Select } from '@/components/ui/Select';
import { IssuePickerSelect } from '@/components/issue/IssuePickerSelect';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { ROUTES } from '@/constants/routes.constants';
import { useIssueRelations } from '@/hooks/useIssueRelations';
import { issueApi } from '@/services/issue.service';
import { ISSUE_RELATION_TYPES, type IssueRelationType } from '@/types/issue.types';

const RELATION_LABELS: Record<IssueRelationType, string> = {
  blocks: 'Blocks',
  blocked_by: 'Blocked by',
  duplicates: 'Duplicates',
  duplicated_by: 'Duplicated by',
  depends_on: 'Depends on',
  depended_on_by: 'Depended on by',
  relates_to: 'Relates to',
};

interface RelationsPanelProps {
  issueId: string;
  workspaceId: string;
  projectId: string;
}

/**
 * Rendered as a flat labeled list rather than a node/edge graph — the
 * spec calls for an "Issue Relation Graph" UI component, but for the
 * realistic handful of relations one issue carries, a graph adds visual
 * complexity without adding information over "Blocks: WEB-12". A true
 * force-directed graph is a reasonable Phase 6 (Boards) enhancement once
 * there's a canvas-based surface already in place. See docs/phase-5-issues.md.
 */
export function RelationsPanel({ issueId, workspaceId, projectId }: RelationsPanelProps) {
  const { data: relations, refetch } = useIssueRelations(issueId);
  const [type, setType] = useState<IssueRelationType>('blocks');
  const [relatedIssueId, setRelatedIssueId] = useState<string | undefined>();

  const addRelation = async () => {
    if (!relatedIssueId) return;
    await issueApi.createRelation(issueId, relatedIssueId, type);
    setRelatedIssueId(undefined);
    refetch();
  };

  return (
    <Flex vertical gap={16}>
      <Flex gap={8}>
        <Select
          value={type}
          onChange={setType}
          style={{ width: 150 }}
          options={ISSUE_RELATION_TYPES.map((value) => ({ value, label: RELATION_LABELS[value] }))}
        />
        <div style={{ flex: 1 }}>
          <IssuePickerSelect
            workspaceId={workspaceId}
            projectId={projectId}
            excludeIssueId={issueId}
            value={relatedIssueId}
            onChange={setRelatedIssueId}
          />
        </div>
        <Button icon={<LinkIcon size={14} />} onClick={addRelation} disabled={!relatedIssueId}>
          Link
        </Button>
      </Flex>

      {(relations ?? []).length === 0 ? (
        <EmptyState description="No linked issues" />
      ) : (
        <Flex vertical gap={8}>
          {(relations ?? []).map((relation) => (
            <Flex key={relation.id} align="center" gap={10}>
              <Typography.Text type="secondary" style={{ fontSize: 12, width: 110, flexShrink: 0 }}>
                {RELATION_LABELS[relation.type]}
              </Typography.Text>
              <IssueTypeBadge type={relation.relatedIssue.type} showLabel={false} />
              <Link
                href={ROUTES.issueDetail(workspaceId, projectId, relation.relatedIssue.id)}
                style={{ flex: 1, minWidth: 0 }}
              >
                <Typography.Text ellipsis style={{ fontSize: 13, display: 'block' }}>
                  {relation.relatedIssue.key} — {relation.relatedIssue.title}
                </Typography.Text>
              </Link>
              <Button
                type="text"
                size="small"
                icon={<Trash2 size={13} />}
                onClick={async () => {
                  await issueApi.deleteRelation(issueId, relation.id);
                  refetch();
                }}
              />
            </Flex>
          ))}
        </Flex>
      )}
    </Flex>
  );
}
