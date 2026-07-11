import { Types } from 'mongoose';

import type { RecentItemEntityType } from '@/constants/search.constants';
import type { RecentItemDto } from '@/interfaces/search.interface';
import { recentItemRepository } from '@/repositories/recentItem.repository';
import { resolveEntitySummary } from '@/services/entitySummary.service';
import { toRecentItemDto } from '@/utils/searchMapper.util';

export const recentItemService = {
  /** Called by the frontend right after opening an issue/project/board/sprint/release detail page — a lightweight "I viewed this" beacon, not a full page-view analytics system. */
  async record(
    userId: string,
    workspaceId: string,
    entityType: RecentItemEntityType,
    entityId: string,
  ): Promise<void> {
    await recentItemRepository.record(
      new Types.ObjectId(userId),
      new Types.ObjectId(workspaceId),
      entityType,
      new Types.ObjectId(entityId),
    );
  },

  async listForUser(
    userId: string,
    workspaceId: string,
    limit: number,
    entityType?: RecentItemEntityType,
  ): Promise<RecentItemDto[]> {
    const items = await recentItemRepository.listForUser(userId, workspaceId, limit, entityType);
    const resolved = await Promise.all(
      items.map((item) => resolveEntitySummary(item.entityType, item.entityId.toString())),
    );
    return items.map((item, index) => toRecentItemDto(item, resolved[index] ?? null));
  },
};
