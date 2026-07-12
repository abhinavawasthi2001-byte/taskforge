import { ROUTES } from '@/constants/routes.constants';
import type { Notification } from '@/types/notification.types';

/**
 * Deep-link target for a notification — the click handler for cards, the
 * drawer, and browser-push clicks all resolve through here. A notification
 * carries workspace/project/issue ids plus an entity ref; the most
 * specific routable thing wins. Sprint notifications route to the
 * project's Boards list rather than the sprint itself — a sprint page
 * needs its boardId, which a notification deliberately doesn't carry
 * (freezing MORE routing state at dispatch time means MORE ways for an
 * old link to dangle after a board moves).
 */
export function buildNotificationRoute(notification: Notification): string | null {
  const { workspaceId, projectId, issueId, entityType, entityId } = notification;

  if (issueId && workspaceId && projectId) {
    return ROUTES.issueDetail(workspaceId, projectId, issueId);
  }

  switch (entityType) {
    case 'release':
      return workspaceId && projectId && entityId
        ? ROUTES.projectRelease(workspaceId, projectId, entityId)
        : null;
    case 'sprint':
      return workspaceId && projectId ? ROUTES.projectBoards(workspaceId, projectId) : null;
    case 'project':
      return workspaceId && projectId ? ROUTES.projectDashboard(workspaceId, projectId) : null;
    case 'announcement':
      return workspaceId ? ROUTES.workspaceAnnouncements(workspaceId) : null;
    case 'workspace':
      return workspaceId ? ROUTES.workspaceDashboard(workspaceId) : null;
    default:
      if (workspaceId && projectId) return ROUTES.projectDashboard(workspaceId, projectId);
      if (workspaceId) return ROUTES.workspaceDashboard(workspaceId);
      return null;
  }
}
