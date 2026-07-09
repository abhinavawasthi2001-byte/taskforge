'use client';

import { Flex, Typography } from 'antd';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { issueApi } from '@/services/issue.service';
import type { IssueListItem } from '@/types/issue.types';

interface GlobalIssueSearchModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Ctrl/Cmd+K "Global Search" (spec keyboard shortcut) — scoped to
 * issues for Phase 5; a true cross-entity search (projects, people,
 * documents) is a natural extension once those have their own search
 * indexes, not before.
 */
export function GlobalIssueSearchModal({ open, onClose }: GlobalIssueSearchModalProps) {
  const router = useRouter();
  const { currentWorkspace } = useWorkspaceContext();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<IssueListItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    if (!currentWorkspace || query.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    const timeout = setTimeout(() => {
      issueApi
        .list({ workspaceId: currentWorkspace.id, search: query.trim(), limit: 10 })
        .then((page) => setResults(page.items))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timeout);
  }, [query, currentWorkspace]);

  const goToIssue = (issue: IssueListItem) => {
    if (!currentWorkspace) return;
    router.push(ROUTES.issueDetail(currentWorkspace.id, issue.projectId, issue.id));
    onClose();
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Search issues" destroyOnClose>
      <Flex vertical gap={12}>
        <Input
          autoFocus
          placeholder="Search by key or title…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {loading && <Typography.Text type="secondary">Searching…</Typography.Text>}
        {!loading && query.trim().length >= 2 && results.length === 0 && (
          <EmptyState description="No matching issues" />
        )}
        <Flex vertical gap={2}>
          {results.map((issue) => (
            <Flex
              key={issue.id}
              align="center"
              gap={10}
              style={{ padding: '8px 6px', borderRadius: 6, cursor: 'pointer' }}
              onClick={() => goToIssue(issue)}
            >
              <IssueTypeBadge type={issue.type} showLabel={false} />
              <Typography.Text type="secondary" style={{ fontSize: 12, width: 60 }}>
                {issue.key}
              </Typography.Text>
              <Typography.Text ellipsis style={{ fontSize: 13, flex: 1 }}>
                {issue.title}
              </Typography.Text>
            </Flex>
          ))}
        </Flex>
      </Flex>
    </Modal>
  );
}
