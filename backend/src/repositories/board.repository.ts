import { Types, type UpdateQuery } from 'mongoose';

import { BoardModel, type IBoard } from '@/models/board.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

interface ListBoardsFilter {
  projectId: Types.ObjectId;
  isArchived?: boolean;
}

export const boardRepository = {
  create(data: Partial<IBoard>): Promise<IBoard> {
    return BoardModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IBoard | null> {
    return BoardModel.findById(id).exec();
  },

  async list(
    filter: ListBoardsFilter,
    cursor: string | undefined,
    limit: number,
  ): Promise<CursorPaginationResult<IBoard>> {
    const query: Record<string, unknown> = {
      projectId: filter.projectId,
      isArchived: filter.isArchived ?? false,
    };
    const rows = await BoardModel.find({ ...query, ...buildCursorMatch(cursor) })
      .sort({ _id: -1 })
      .limit(limit + 1)
      .exec();
    return paginateResults(rows, limit);
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IBoard>): Promise<IBoard | null> {
    return BoardModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await BoardModel.deleteOne({ _id: id }).exec();
  },

  addFavorite(id: Types.ObjectId | string, userId: Types.ObjectId): Promise<IBoard | null> {
    return BoardModel.findByIdAndUpdate(
      id,
      { $addToSet: { favoritedByUserIds: userId } },
      { new: true },
    ).exec();
  },

  removeFavorite(id: Types.ObjectId | string, userId: Types.ObjectId): Promise<IBoard | null> {
    return BoardModel.findByIdAndUpdate(
      id,
      { $pull: { favoritedByUserIds: userId } },
      { new: true },
    ).exec();
  },

  addPin(id: Types.ObjectId | string, userId: Types.ObjectId): Promise<IBoard | null> {
    return BoardModel.findByIdAndUpdate(
      id,
      { $addToSet: { pinnedByUserIds: userId } },
      { new: true },
    ).exec();
  },

  removePin(id: Types.ObjectId | string, userId: Types.ObjectId): Promise<IBoard | null> {
    return BoardModel.findByIdAndUpdate(
      id,
      { $pull: { pinnedByUserIds: userId } },
      { new: true },
    ).exec();
  },
};
