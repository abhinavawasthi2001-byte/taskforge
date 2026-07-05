import type { Types, UpdateQuery } from 'mongoose';

import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';
import { WorkspaceModel, type IWorkspace } from '@/models/workspace.model';

interface ListWorkspacesFilter {
  workspaceIds: Types.ObjectId[];
  isArchived?: boolean;
  search?: string;
  ownerId?: Types.ObjectId;
  excludeOwnerId?: Types.ObjectId;
}

export const workspaceRepository = {
  create(data: Partial<IWorkspace>): Promise<IWorkspace> {
    return WorkspaceModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IWorkspace | null> {
    return WorkspaceModel.findById(id).exec();
  },

  findBySlug(slug: string): Promise<IWorkspace | null> {
    return WorkspaceModel.findOne({ slug: slug.toLowerCase() }).exec();
  },

  findByInviteLinkTokenHash(tokenHash: string): Promise<IWorkspace | null> {
    return WorkspaceModel.findOne({ inviteLinkTokenHash: tokenHash }).exec();
  },

  async listForMembership(
    filter: ListWorkspacesFilter,
    cursor: string | undefined,
    limit: number,
  ): Promise<CursorPaginationResult<IWorkspace>> {
    const query: Record<string, unknown> = {
      _id: { $in: filter.workspaceIds },
      ...buildCursorMatch(cursor),
    };

    if (filter.isArchived !== undefined) {
      query.isArchived = filter.isArchived;
    }
    if (filter.search) {
      query.name = { $regex: filter.search.trim(), $options: 'i' };
    }
    if (filter.ownerId) {
      query.ownerId = filter.ownerId;
    }
    if (filter.excludeOwnerId) {
      query.ownerId = { $ne: filter.excludeOwnerId };
    }

    const rows = await WorkspaceModel.find(query)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .exec();

    return paginateResults(rows, limit);
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IWorkspace>,
  ): Promise<IWorkspace | null> {
    return WorkspaceModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await WorkspaceModel.deleteOne({ _id: id }).exec();
  },
};
