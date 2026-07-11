'use client';

import { Flex, Typography } from 'antd';
import { useParams, useRouter } from 'next/navigation';

import { EmptyState } from '@/components/ui/EmptyState';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { EntityListRow } from '@/components/search';
import { useFavorites } from '@/hooks/useFavorites';
import { usePinnedItems } from '@/hooks/usePinnedItems';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { favoriteApi } from '@/services/favorite.service';
import { pinnedItemApi } from '@/services/pinnedItem.service';
import { buildEntityRoute } from '@/utils/buildEntityRoute.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/**
 * Shows Issue/Sprint/Saved-Search favorites and pins — the generic
 * mechanism this phase adds. Favorited PROJECTS/BOARDS keep living on
 * their own list pages (Projects List's "Favorites" filter tab; Boards
 * don't have an aggregating view at all yet) — see
 * `docs/phase-8-search-productivity.md` for why those two were left as
 * they were rather than migrated onto this generic mechanism.
 */
export default function WorkspaceFavoritesPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const router = useRouter();
  const { switchWorkspace, currentWorkspace } = useWorkspaceContext();
  const { data: favorites, isLoading: favoritesLoading, refetch: refetchFavorites } = useFavorites();
  const { data: pinnedItems, isLoading: pinnedLoading, refetch: refetchPinned } = usePinnedItems();

  const openEntity = (entityType: string, entityId: string, route: { workspaceId: string; projectId?: string; boardId?: string } | null) => {
    const path = buildEntityRoute(entityType, entityId, route);
    if (!path || !route) return;
    if (route.workspaceId !== currentWorkspace?.id) switchWorkspace(route.workspaceId);
    router.push(path);
  };

  return (
    <div>
      <PageHeader title="Favorites & Pinned" subtitle="Issues, sprints, and saved searches you've starred or pinned" />

      <Tabs
        defaultActiveKey="favorites"
        items={[
          {
            key: 'favorites',
            label: 'Favorites',
            children: favoritesLoading ? (
              <ListRowsSkeleton rows={5} avatarSize={0} lines={2} />
            ) : !favorites || favorites.length === 0 ? (
              <EmptyState description="No favorites yet — star an issue, sprint, or saved search" />
            ) : (
              <Flex vertical gap={8}>
                {favorites.map((favorite) => (
                  <EntityListRow
                    key={favorite.id}
                    entityType={favorite.entityType}
                    title={favorite.title}
                    subtitle={favorite.subtitle}
                    isStale={favorite.isStale}
                    onClick={() => openEntity(favorite.entityType, favorite.entityId, favorite.route)}
                    onRemove={() =>
                      favoriteApi
                        .remove(favorite.id)
                        .then(() => refetchFavorites())
                        .catch((error) => messageHelper.error(getErrorMessage(error)))
                    }
                  />
                ))}
              </Flex>
            ),
          },
          {
            key: 'pinned',
            label: 'Pinned',
            children: pinnedLoading ? (
              <ListRowsSkeleton rows={5} avatarSize={0} lines={2} />
            ) : !pinnedItems || pinnedItems.length === 0 ? (
              <EmptyState description="Nothing pinned yet" />
            ) : (
              <Flex vertical gap={8}>
                {pinnedItems.map((item) => (
                  <EntityListRow
                    key={item.id}
                    entityType={item.entityType}
                    title={item.title}
                    subtitle={item.subtitle}
                    isStale={item.isStale}
                    onClick={() => openEntity(item.entityType, item.entityId, item.route)}
                    onRemove={() =>
                      pinnedItemApi
                        .remove(item.id)
                        .then(() => refetchPinned())
                        .catch((error) => messageHelper.error(getErrorMessage(error)))
                    }
                    removeLabel="Unpin"
                  />
                ))}
              </Flex>
            ),
          },
        ]}
      />

      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        Favorited projects appear under Projects → Favorites. Favorited/pinned boards are starred directly on the board.
      </Typography.Text>
    </div>
  );
}
