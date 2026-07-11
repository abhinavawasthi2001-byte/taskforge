'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { messageHelper } from '@/components/ui/messageHelper';
import { TableSkeleton } from '@/components/ui/TableSkeleton';
import { BulkActionsBar } from '@/components/issue/BulkActionsBar';
import { IssueFilterBar } from '@/components/issue/IssueFilterBar';
import { IssueListRows } from '@/components/issue/IssueListRows';
import { IssueQuickViewDrawer } from '@/components/issue/IssueQuickViewDrawer';
import { IssueTable } from '@/components/issue/IssueTable';
import { useProjectIssuesRealtime } from '@/hooks/useProjectIssuesRealtime';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { issueApi } from '@/services/issue.service';
import type { IssueListFilter, IssueListItem, IssueSort, IssueViewMode } from '@/types/issue.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const PAGE_SIZE = 50;

interface IssuesListViewProps {
  workspaceId: string;
  /** Omitted for the workspace-wide "Issues" nav page — scopes the list to one project otherwise. */
  projectId?: string;
  /** Seeds the filter toggle — lets a deep link (e.g. the Sidebar's "My Issues"/"Assigned to me" shortcuts) land pre-filtered instead of always opening on `'all'`. */
  initialFilter?: IssueListFilter;
}

/**
 * Shared by both the workspace-wide Issues page and a project's own
 * Issues tab (see docs/phase-5-issues.md) — cursor-paginated "Load more"
 * via local state + direct service calls, the same convention Phase 3's
 * Workspaces List page established, rather than TanStack Query's
 * `useInfiniteQuery`.
 */
export function IssuesListView({ workspaceId, projectId, initialFilter }: IssuesListViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<IssueListFilter>(initialFilter ?? 'all');
  const [sort, setSort] = useState<IssueSort>('recent_created');
  const [viewMode, setViewMode] = useState<IssueViewMode>('table');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [items, setItems] = useState<IssueListItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [preview, setPreview] = useState<{ issueId: string; projectId: string } | null>(null);

  const { statusesById, prioritiesById, labelsById, statuses, priorities } = useProjectTaxonomy(
    projectId ?? null,
  );

  useProjectIssuesRealtime(projectId ?? null);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const load = () => {
    let cancelled = false;
    setIsLoading(true);
    setSelectedIds([]);

    issueApi
      .list({
        workspaceId,
        projectId,
        search: search || undefined,
        filter: filter === 'all' ? undefined : filter,
        sort,
        limit: PAGE_SIZE,
      })
      .then((page) => {
        if (cancelled) return;
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  };

  useEffect(load, [workspaceId, projectId, search, filter, sort]);

  const handleLoadMore = async () => {
    if (!cursor) return;
    setIsLoadingMore(true);
    try {
      const page = await issueApi.list({
        workspaceId,
        projectId,
        search: search || undefined,
        filter: filter === 'all' ? undefined : filter,
        sort,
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

  return (
    <div>
      <IssueFilterBar
        search={searchInput}
        onSearchChange={setSearchInput}
        filter={filter}
        onFilterChange={setFilter}
        sort={sort}
        onSortChange={setSort}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {projectId && (
        <BulkActionsBar
          selectedIds={selectedIds}
          statuses={statuses}
          priorities={priorities}
          onDone={load}
        />
      )}

      {isLoading ? (
        viewMode === 'table' ? (
          <TableSkeleton
            columnWidths={[36, 100, 40, 260, 130, 110, 180, 60, 100, 110]}
            rows={7}
            rowHeight={54}
          />
        ) : viewMode === 'compact' ? (
          <TableSkeleton
            columnWidths={[14, 60, 280, 20]}
            rows={8}
            rowHeight={36}
            bordered={false}
          />
        ) : (
          <TableSkeleton columnWidths={[16, 70, 320, 90, 80, 24]} rows={6} rowHeight={48} bordered={false} />
        )
      ) : viewMode === 'table' ? (
        <IssueTable
          items={items}
          workspaceId={workspaceId}
          statusesById={statusesById}
          prioritiesById={prioritiesById}
          labelsById={labelsById}
          selectedIds={projectId ? selectedIds : undefined}
          onSelectedIdsChange={projectId ? setSelectedIds : undefined}
          onPreview={(issueId, issueProjectId) => setPreview({ issueId, projectId: issueProjectId })}
        />
      ) : (
        <IssueListRows
          items={items}
          workspaceId={workspaceId}
          statusesById={statusesById}
          prioritiesById={prioritiesById}
          labelsById={labelsById}
          compact={viewMode === 'compact'}
          selectedIds={projectId ? selectedIds : undefined}
          onSelectedIdsChange={projectId ? setSelectedIds : undefined}
          onPreview={(issueId, issueProjectId) => setPreview({ issueId, projectId: issueProjectId })}
        />
      )}

      {cursor && (
        <Button style={{ marginTop: 16 }} loading={isLoadingMore} onClick={handleLoadMore}>
          Load more
        </Button>
      )}

      <IssueQuickViewDrawer
        issueId={preview?.issueId ?? null}
        workspaceId={workspaceId}
        projectId={preview?.projectId ?? ''}
        onClose={() => setPreview(null)}
        onChanged={load}
      />
    </div>
  );
}
