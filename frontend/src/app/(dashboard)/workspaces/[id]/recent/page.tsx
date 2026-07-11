'use client';

import { Flex } from 'antd';
import { useParams, useRouter } from 'next/navigation';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { EntityListRow } from '@/components/search';
import { ROUTES } from '@/constants/routes.constants';
import { useRecentItems } from '@/hooks/useRecentItems';
import { useRecentSearches } from '@/hooks/useRecentSearches';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { searchApi } from '@/services/search.service';
import { buildEntityRoute } from '@/utils/buildEntityRoute.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/** Recently Viewed pages + Recent Searches — the spec's "Recent Activity" page. Recent Items and Recent Searches are two distinct backend concepts (`RecentItem` vs `RecentSearch`), shown here as two tabs of one page. */
export default function WorkspaceRecentActivityPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const router = useRouter();
  const { switchWorkspace, currentWorkspace } = useWorkspaceContext();
  const { data: recentItems, isLoading: itemsLoading } = useRecentItems(workspaceId, 30);
  const { data: recentSearches, isLoading: searchesLoading, refetch: refetchSearches } = useRecentSearches(30);

  const openEntity = (entityType: string, entityId: string, route: { workspaceId: string; projectId?: string; boardId?: string } | null) => {
    const path = buildEntityRoute(entityType, entityId, route);
    if (!path || !route) return;
    if (route.workspaceId !== currentWorkspace?.id) switchWorkspace(route.workspaceId);
    router.push(path);
  };

  return (
    <div>
      <PageHeader title="Recent Activity" subtitle="Pages you've viewed and searches you've run recently" />

      <Tabs
        defaultActiveKey="items"
        items={[
          {
            key: 'items',
            label: 'Recently Viewed',
            children: itemsLoading ? (
              <ListRowsSkeleton rows={5} avatarSize={0} lines={2} />
            ) : !recentItems || recentItems.length === 0 ? (
              <EmptyState description="Nothing viewed yet" />
            ) : (
              <Flex vertical gap={8}>
                {recentItems.map((item) => (
                  <EntityListRow
                    key={item.id}
                    entityType={item.entityType}
                    title={item.title}
                    subtitle={item.subtitle}
                    isStale={item.isStale}
                    onClick={() => openEntity(item.entityType, item.entityId, item.route)}
                  />
                ))}
              </Flex>
            ),
          },
          {
            key: 'searches',
            label: 'Recent Searches',
            children: searchesLoading ? (
              <ListRowsSkeleton rows={5} avatarSize={0} lines={1} />
            ) : !recentSearches || recentSearches.length === 0 ? (
              <EmptyState description="No searches yet" />
            ) : (
              <Flex vertical gap={16}>
                <Flex vertical gap={6}>
                  {recentSearches.map((entry) => (
                    <Flex
                      key={entry.id}
                      align="center"
                      gap={10}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 'var(--tf-radius-control)',
                        border: '1px solid var(--tf-color-border)',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--tf-font-mono, monospace)',
                          fontSize: 12.5,
                          flex: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {entry.queryString}
                      </span>
                      <Button
                        size="small"
                        onClick={() => router.push(ROUTES.workspaceSearch(workspaceId))}
                      >
                        Open in Search
                      </Button>
                      <Button
                        type="text"
                        size="small"
                        onClick={() =>
                          searchApi
                            .deleteRecentSearch(entry.id)
                            .then(() => refetchSearches())
                            .catch((error) => messageHelper.error(getErrorMessage(error)))
                        }
                      >
                        Remove
                      </Button>
                    </Flex>
                  ))}
                </Flex>
                <Button
                  danger
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() =>
                    searchApi
                      .clearRecentSearches()
                      .then(() => refetchSearches())
                      .catch((error) => messageHelper.error(getErrorMessage(error)))
                  }
                >
                  Clear all
                </Button>
              </Flex>
            ),
          },
        ]}
      />
    </div>
  );
}
