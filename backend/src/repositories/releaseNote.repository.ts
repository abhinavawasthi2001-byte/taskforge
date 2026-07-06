import { Types } from 'mongoose';

import { ReleaseNoteModel, type IReleaseNote } from '@/models/releaseNote.model';

export const releaseNoteRepository = {
  async save(releaseId: Types.ObjectId | string, content: string): Promise<IReleaseNote> {
    return ReleaseNoteModel.findOneAndUpdate(
      { releaseId },
      { $set: { content } },
      { upsert: true, new: true },
    ).exec() as Promise<IReleaseNote>;
  },

  findByRelease(releaseId: Types.ObjectId | string): Promise<IReleaseNote | null> {
    return ReleaseNoteModel.findOne({ releaseId }).exec();
  },

  async deleteByRelease(releaseId: Types.ObjectId | string): Promise<void> {
    await ReleaseNoteModel.deleteOne({ releaseId }).exec();
  },
};
