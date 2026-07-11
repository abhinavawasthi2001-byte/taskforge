'use client';

import { Flex, Typography } from 'antd';

import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import type { SearchIssueHit } from '@/types/search.types';

interface SearchResultRowProps {
  issue: SearchIssueHit;
  onClick: () => void;
}

/** One row in the Advanced Issue Search results list — the spec's "Search Result Card." */
export function SearchResultRow({ issue, onClick }: SearchResultRowProps) {
  return (
    <Flex
      align="center"
      gap={10}
      onClick={onClick}
      style={{
        padding: '10px 12px',
        borderRadius: 'var(--tf-radius-control)',
        border: '1px solid var(--tf-color-border)',
        cursor: 'pointer',
      }}
    >
      <IssueTypeBadge type={issue.type} showLabel={false} />
      <Typography.Text type="secondary" style={{ fontSize: 12, width: 90, flexShrink: 0 }}>
        {issue.key}
      </Typography.Text>
      <Typography.Text ellipsis style={{ fontSize: 13.5, flex: 1 }}>
        {issue.title}
      </Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 11.5, flexShrink: 0 }}>
        {issue.projectKey}
      </Typography.Text>
    </Flex>
  );
}
