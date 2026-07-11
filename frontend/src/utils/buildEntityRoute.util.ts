import { ROUTES } from '@/constants/routes.constants';
import type { EntityRoute } from '@/types/search.types';

/**
 * Turns `{entityType, entityId, route}` (the shape every Favorites/
 * Pinned/Recently-Viewed row carries) into a real `ROUTES.*` path.
 * Returns `null` for entity types this app has no direct detail page for
 * (`savedSearch` routes to the Advanced Search page separately) or when
 * `route` is missing (a stale row with nothing left to resolve).
 */
export function buildEntityRoute(
  entityType: string,
  entityId: string,
  route: EntityRoute | null,
): string | null {
  if (!route) return null;

  switch (entityType) {
    case 'issue':
      return route.projectId ? ROUTES.issueDetail(route.workspaceId, route.projectId, entityId) : null;
    case 'sprint':
      return route.projectId && route.boardId
        ? ROUTES.projectBoardSprint(route.workspaceId, route.projectId, route.boardId, entityId)
        : null;
    case 'project':
      return ROUTES.projectDashboard(route.workspaceId, entityId);
    case 'board':
      return route.projectId ? ROUTES.projectBoard(route.workspaceId, route.projectId, entityId) : null;
    case 'release':
      return route.projectId ? ROUTES.projectRelease(route.workspaceId, route.projectId, entityId) : null;
    default:
      return null;
  }
}
