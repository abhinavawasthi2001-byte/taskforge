import { Types } from 'mongoose';

import type { PinnableEntityType } from '@/constants/search.constants';
import type { PinnedItemDto } from '@/interfaces/search.interface';
import { pinnedItemRepository } from '@/repositories/pinnedItem.repository';
import { resolveEntitySummary } from '@/services/entitySummary.service';
import { ApiError } from '@/utils/ApiError.util';
import { toPinnedItemDto } from '@/utils/searchMapper.util';

/** Same Issue/Sprint/SavedSearch-only scope as `favorite.service.ts` — see that file's doc comment. Board/Project keep their own pin mechanism. */
export const pinnedItemService = {
  async add(userId: string, entityType: PinnableEntityType, entityId: string): Promise<PinnedItemDto> {
    const existing = await pinnedItemRepository.findOne(userId, entityType, entityId);
    const pinnedItem =
      existing ??
      (await pinnedItemRepository.create({
        userId: new Types.ObjectId(userId),
        entityType,
        entityId: new Types.ObjectId(entityId),
      }));
    const resolved = await resolveEntitySummary(entityType, entityId);
    return toPinnedItemDto(pinnedItem, resolved);
  },

  async remove(id: string, userId: string): Promise<void> {
    const removed = await pinnedItemRepository.deleteById(id, userId);
    if (!removed) throw new ApiError(404, 'Pinned item not found');
  },

  async listForUser(userId: string, entityType?: PinnableEntityType): Promise<PinnedItemDto[]> {
    const pinnedItems = await pinnedItemRepository.listForUser(userId, entityType);
    const resolved = await Promise.all(
      pinnedItems.map((item) => resolveEntitySummary(item.entityType, item.entityId.toString())),
    );
    return pinnedItems.map((item, index) => toPinnedItemDto(item, resolved[index] ?? null));
  },
};
