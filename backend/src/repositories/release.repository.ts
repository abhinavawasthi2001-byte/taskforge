import { Types, type UpdateQuery } from 'mongoose';

import type { ReleaseStatus } from '@/constants/sprint.constants';
import { ReleaseModel, type IRelease } from '@/models/release.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export const releaseRepository = {
  create(data: Partial<IRelease>): Promise<IRelease> {
    return ReleaseModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IRelease | null> {
    return ReleaseModel.findById(id).exec();
  },

  async list(
    projectId: Types.ObjectId | string,
    options: { status?: ReleaseStatus; cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<IRelease>> {
    const query: Record<string, unknown> = { projectId, ...buildCursorMatch(options.cursor) };
    if (options.status) query.status = options.status;
    const rows = await ReleaseModel.find(query)
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .exec();
    return paginateResults(rows, options.limit);
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IRelease>): Promise<IRelease | null> {
    return ReleaseModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ReleaseModel.deleteOne({ _id: id }).exec();
  },
};
