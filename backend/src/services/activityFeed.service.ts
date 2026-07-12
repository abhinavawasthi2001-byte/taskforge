import type { Types } from 'mongoose';

import type { ActivityAction } from '@/constants/notification.constants';
import type { ActivityDto } from '@/interfaces/notification.interface';
import type { CursorPageDto } from '@/interfaces/issue.interface';
import { activityRepository } from '@/repositories/activity.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { emitToWorkspace } from '@/socket/socketManager';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { logger } from '@/utils/logger.util';
import { toActivityDto } from '@/utils/notificationMapper.util';

export interface ActivityLogInput {
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId | null;
  issueId?: Types.ObjectId | null;
  actorUserId: Types.ObjectId;
  action: ActivityAction;
  /** Display ingredients frozen at write time (issue key, member name, sprint name) — the frontend's describe util renders sentences from these without lookups. */
  metadata?: Record<string, unknown>;
}

export interface ActivityFeedFilters {
  cursor?: string;
  limit?: number;
  action?: ActivityAction;
  actorUserId?: string;
}

/**
 * The unified Activity Center feed. `log` is called from the same Phase 9
 * hook points that dispatch notifications; reads are plain indexed finds.
 * The five per-entity activity logs (Phases 3–7) are untouched — they
 * remain each entity's own complete history, while this feed answers
 * "what's happening across this workspace/project" with one indexed
 * query. See docs/phase-9-notifications.md for the trade-off analysis
 * (unified write-time feed vs read-time $unionWith over five collections).
 */
export const activityFeedService = {
  /** Best-effort, like notification dispatch — a feed-write failure never fails the mutating request that triggered it. */
  async log(input: ActivityLogInput): Promise<void> {
    try {
      await activityRepository.log(input);
      emitToWorkspace(input.workspaceId.toString(), 'activity:new', {
        workspaceId: input.workspaceId.toString(),
        projectId: input.projectId?.toString() ?? null,
      });
    } catch (error) {
      logger.error('Activity feed write failed', error);
    }
  },

  /** GET /api/activity — everything across every workspace the caller belongs to ("my world" feed). */
  async feedForUser(
    userId: string,
    filters: ActivityFeedFilters,
  ): Promise<CursorPageDto<ActivityDto>> {
    const workspaceIds = await workspaceMemberRepository.listWorkspaceIdsForUser(userId);
    if (workspaceIds.length === 0) {
      return { items: [], nextCursor: null };
    }
    const page = await activityRepository.listForWorkspaces(workspaceIds, {
      ...filters,
      limit: resolveLimit(filters.limit),
    });
    return { items: page.items.map(toActivityDto), nextCursor: page.nextCursor };
  },

  /** GET /api/activity/workspace/:id — route middleware has already verified workspace membership. */
  async feedForWorkspace(
    workspaceId: string,
    filters: ActivityFeedFilters,
  ): Promise<CursorPageDto<ActivityDto>> {
    const page = await activityRepository.listForWorkspaces([workspaceId], {
      ...filters,
      limit: resolveLimit(filters.limit),
    });
    return { items: page.items.map(toActivityDto), nextCursor: page.nextCursor };
  },

  /** GET /api/activity/project/:id — route middleware has already applied the visibility-tiered project access rule. */
  async feedForProject(
    projectId: string,
    filters: ActivityFeedFilters,
  ): Promise<CursorPageDto<ActivityDto>> {
    const page = await activityRepository.listForProject(projectId, {
      ...filters,
      limit: resolveLimit(filters.limit),
    });
    return { items: page.items.map(toActivityDto), nextCursor: page.nextCursor };
  },
};
