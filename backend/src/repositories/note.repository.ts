import { Types, type UpdateQuery } from 'mongoose';

import { NoteModel, type INote } from '@/models/note.model';

export const noteRepository = {
  create(data: Partial<INote>): Promise<INote> {
    return NoteModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<INote | null> {
    return NoteModel.findById(id).exec();
  },

  findList(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string | null): Promise<INote[]> {
    // If workspaceId is provided, query notes for that workspace. Otherwise, query personal notes (workspaceId: null)
    return NoteModel.find({
      userId,
      workspaceId: workspaceId ? new Types.ObjectId(workspaceId) : null,
    })
      .sort({ isPinned: -1, updatedAt: -1 })
      .exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<INote>): Promise<INote | null> {
    return NoteModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await NoteModel.deleteOne({ _id: id }).exec();
  },
};
