import { Types } from 'mongoose';

import { BoardFilterModel, type IBoardFilter } from '@/models/boardFilter.model';

export const boardFilterRepository = {
  create(data: Partial<IBoardFilter>): Promise<IBoardFilter> {
    return BoardFilterModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IBoardFilter | null> {
    return BoardFilterModel.findById(id).exec();
  },

  findByBoardAndUser(
    boardId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
  ): Promise<IBoardFilter[]> {
    return BoardFilterModel.find({ boardId, userId }).sort({ createdAt: -1 }).exec();
  },

  async updateById(
    id: Types.ObjectId | string,
    update: Partial<Pick<IBoardFilter, 'name' | 'filterData' | 'isDefault'>>,
  ): Promise<IBoardFilter | null> {
    return BoardFilterModel.findByIdAndUpdate(id, { $set: update }, { new: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await BoardFilterModel.deleteOne({ _id: id }).exec();
  },

  async deleteByBoard(boardId: Types.ObjectId | string): Promise<void> {
    await BoardFilterModel.deleteMany({ boardId }).exec();
  },
};
