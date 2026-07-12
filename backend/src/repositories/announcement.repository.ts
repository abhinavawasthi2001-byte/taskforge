import { AnnouncementModel, type IAnnouncement } from '@/models/announcement.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';
import type { PopulatedActor, WithActor } from '@/utils/notificationMapper.util';

const AUTHOR_FIELDS = 'firstName lastName avatarUrl';

export const announcementRepository = {
  create(data: {
    workspaceId: string;
    authorUserId: string;
    title: string;
    body: string;
    isPinned: boolean;
    expiresAt: Date | null;
  }): Promise<IAnnouncement> {
    return AnnouncementModel.create(data);
  },

  findById(id: string): Promise<IAnnouncement | null> {
    return AnnouncementModel.findById(id).exec();
  },

  async findByIdWithAuthor(id: string): Promise<WithActor<IAnnouncement, 'authorUserId'> | null> {
    return AnnouncementModel.findById(id)
      .populate<{ authorUserId: PopulatedActor | null }>('authorUserId', AUTHOR_FIELDS)
      .exec();
  },

  /** Pinned-first, then newest — the banner takes the head of this list. */
  async listForWorkspace(
    workspaceId: string,
    options: { cursor?: string; limit: number; activeOnly?: boolean },
  ): Promise<CursorPaginationResult<WithActor<IAnnouncement, 'authorUserId'>>> {
    const query: Record<string, unknown> = { workspaceId, ...buildCursorMatch(options.cursor) };
    if (options.activeOnly) {
      query.$or = [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }];
    }

    const rows = await AnnouncementModel.find(query)
      .sort({ isPinned: -1, _id: -1 })
      .limit(options.limit + 1)
      .populate<{ authorUserId: PopulatedActor | null }>('authorUserId', AUTHOR_FIELDS)
      .exec();

    return paginateResults(rows, options.limit);
  },

  async updateById(id: string, update: Record<string, unknown>): Promise<void> {
    await AnnouncementModel.updateOne({ _id: id }, { $set: update }).exec();
  },

  async deleteById(id: string): Promise<void> {
    await AnnouncementModel.deleteOne({ _id: id }).exec();
  },
};
