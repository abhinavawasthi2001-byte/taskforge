import { Types, type UpdateQuery } from 'mongoose';

import { BoardColumnModel, type IBoardColumn } from '@/models/boardColumn.model';

export const boardColumnRepository = {
  create(data: Partial<IBoardColumn>): Promise<IBoardColumn> {
    return BoardColumnModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IBoardColumn | null> {
    return BoardColumnModel.findById(id).exec();
  },

  listForBoard(
    boardId: Types.ObjectId | string,
    includeArchived = false,
  ): Promise<IBoardColumn[]> {
    const query: Record<string, unknown> = { boardId };
    if (!includeArchived) query.isArchived = false;
    return BoardColumnModel.find(query).sort({ order: 1 }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IBoardColumn>,
  ): Promise<IBoardColumn | null> {
    return BoardColumnModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await BoardColumnModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForBoard(boardId: Types.ObjectId | string): Promise<void> {
    await BoardColumnModel.deleteMany({ boardId }).exec();
  },

  countForBoard(boardId: Types.ObjectId | string): Promise<number> {
    return BoardColumnModel.countDocuments({ boardId, isArchived: false }).exec();
  },

  /** Bulk-reassigns `order` for a full reordering — small, fixed-size lists (columns), unlike issue positions, so a plain integer reindex is simplest and correct at this scale. */
  async reorder(boardId: Types.ObjectId | string, orderedColumnIds: string[]): Promise<void> {
    await Promise.all(
      orderedColumnIds.map((columnId, index) =>
        BoardColumnModel.updateOne({ _id: columnId, boardId }, { $set: { order: index } }).exec(),
      ),
    );
  },
};
