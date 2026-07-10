import { Types, type UpdateQuery } from 'mongoose';

import { BoardFilterModel, type IBoardFilter } from '@/models/boardFilter.model';

export const boardFilterRepository = {
  create(data: Partial<IBoardFilter>): Promise<IBoardFilter> {
    return BoardFilterModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IBoardFilter | null> {
    return BoardFilterModel.findById(id).exec();
  },

  /** Every filter the user owns, plus every filter shared by teammates on this board. */
  listForBoardAndUser(
    boardId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
  ): Promise<IBoardFilter[]> {
    return BoardFilterModel.find({
      boardId,
      $or: [{ userId }, { isShared: true }],
    })
      .sort({ _id: -1 })
      .exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IBoardFilter>,
  ): Promise<IBoardFilter | null> {
    return BoardFilterModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await BoardFilterModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForBoard(boardId: Types.ObjectId | string): Promise<void> {
    await BoardFilterModel.deleteMany({ boardId }).exec();
  },
};
