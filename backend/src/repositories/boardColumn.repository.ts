import { Types, type UpdateQuery } from 'mongoose';

import { BoardColumnModel, type IBoardColumn } from '@/models/boardColumn.model';

export const boardColumnRepository = {
  create(data: Partial<IBoardColumn>): Promise<IBoardColumn> {
    return BoardColumnModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IBoardColumn | null> {
    return BoardColumnModel.findById(id).exec();
  },

  findByBoardId(boardId: Types.ObjectId | string): Promise<IBoardColumn[]> {
    return BoardColumnModel.find({ boardId, isArchived: false })
      .sort({ order: 1 })
      .exec();
  },

  findAllByBoardId(boardId: Types.ObjectId | string): Promise<IBoardColumn[]> {
    return BoardColumnModel.find({ boardId }).sort({ order: 1 }).exec();
  },

  findByBoardAndStatus(
    boardId: Types.ObjectId | string,
    statusId: Types.ObjectId | string,
  ): Promise<IBoardColumn | null> {
    return BoardColumnModel.findOne({ boardId, statusId }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IBoardColumn>,
  ): Promise<IBoardColumn | null> {
    return BoardColumnModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await BoardColumnModel.deleteOne({ _id: id }).exec();
  },

  /**
   * Bulk-update order values. Receives an array of { id, order } pairs
   * and fires one write per column. Called after a reorder drag.
   */
  async bulkUpdateOrder(updates: Array<{ id: string; order: number }>): Promise<void> {
    await Promise.all(
      updates.map(({ id, order }) =>
        BoardColumnModel.updateOne({ _id: id }, { $set: { order } }).exec(),
      ),
    );
  },

  countByBoard(boardId: Types.ObjectId | string): Promise<number> {
    return BoardColumnModel.countDocuments({ boardId, isArchived: false }).exec();
  },

  getMaxOrder(boardId: Types.ObjectId | string): Promise<number> {
    return BoardColumnModel.findOne({ boardId, isArchived: false })
      .sort({ order: -1 })
      .select('order')
      .lean()
      .exec()
      .then((doc) => (doc ? (doc as { order: number }).order : 0));
  },
};
