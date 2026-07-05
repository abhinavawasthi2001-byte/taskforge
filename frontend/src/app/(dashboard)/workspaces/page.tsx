'use client';

import { Flex, Row, Col } from 'antd';
import { Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { WorkspaceCard } from '@/components/workspace/WorkspaceCard';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { workspaceApi } from '@/services/workspace.service';
import type { Workspace, WorkspaceListFilter } from '@/types/workspace.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const FILTER_TABS: { key: WorkspaceListFilter; label: string }[] = [
  { key: 'active', label: 'Active' },
  { key: 'owned', label: 'Owned' },
  { key: 'joined', label: 'Joined' },
  { key: 'archived', label: 'Archived' },
];

const PAGE_SIZE = 12;

/**
 * Cursor-paginated "Load more" instead of a page-numbered table — matches
 * the backend's cursor API directly and avoids needing a total count.
 * Kept as local state rather than TanStack Query: accumulating pages
 * behind one growing array is simpler here than reaching for
 * `useInfiniteQuery` for a single page in the app.
 */
export default function WorkspacesListPage() {
  const { switchWorkspace } = useWorkspaceContext();
  const [filter, setFilter] = useState<WorkspaceListFilter>('active');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Workspace[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    workspaceApi
      .list({ filter, search: search || undefined, limit: PAGE_SIZE })
      .then((page) => {
        if (cancelled) {
          return;
        }
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [filter, search]);

  const handleLoadMore = async () => {
    if (!cursor) {
      return;
    }
    setIsLoadingMore(true);
    try {
      const page = await workspaceApi.list({
        filter,
        search: search || undefined,
        limit: PAGE_SIZE,
        cursor,
      });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleSelect = (workspace: Workspace) => {
    switchWorkspace(workspace.id);
  };

  return (
    <div>
      <PageHeader
        title="Workspaces"
        subtitle="Every workspace you own or belong to"
        extra={
          <Link href={ROUTES.WORKSPACE_CREATE}>
            <Button type="primary" icon={<Plus size={14} />}>
              Create workspace
            </Button>
          </Link>
        }
      />

      <Flex vertical gap={16}>
        <Flex align="center" justify="space-between" wrap="wrap" gap={12}>
          <Tabs
            activeKey={filter}
            onChange={(key) => setFilter(key as WorkspaceListFilter)}
            items={FILTER_TABS.map((tab) => ({ key: tab.key, label: tab.label }))}
          />
          <Input
            prefix={<Search size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />}
            placeholder="Search workspaces"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            style={{ width: 260 }}
            allowClear
          />
        </Flex>

        {isLoading ? (
          <Loader description="Loading workspaces…" />
        ) : items.length === 0 ? (
          <EmptyState description="No workspaces found" />
        ) : (
          <>
            <Row gutter={[16, 16]}>
              {items.map((workspace) => (
                <Col key={workspace.id} xs={24} sm={12} md={8} lg={6}>
                  <Link href={ROUTES.workspaceDashboard(workspace.id)}>
                    <WorkspaceCard workspace={workspace} onClick={() => handleSelect(workspace)} />
                  </Link>
                </Col>
              ))}
            </Row>

            {cursor && (
              <Flex justify="center">
                <Button loading={isLoadingMore} onClick={handleLoadMore}>
                  Load more
                </Button>
              </Flex>
            )}
          </>
        )}
      </Flex>
    </div>
  );
}
