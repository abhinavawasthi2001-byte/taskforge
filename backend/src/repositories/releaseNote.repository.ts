import { Types, type UpdateQuery } from 'mongoose';

import { ReleaseNoteModel, type IReleaseNote } from '@/models/releaseNote.model';

export const releaseNoteRepository = {
  findByReleaseId(releaseId: Types.ObjectId | string): Promise<IReleaseNote | null> {
    return ReleaseNoteModel.findOne({ releaseId }).exec();
  },

  /** Upserts the 1:1 note doc — a release's note is edited in place, never re-created. */
  upsert(
    releaseId: Types.ObjectId | string,
    update: UpdateQuery<IReleaseNote>,
  ): Promise<IReleaseNote> {
    return ReleaseNoteModel.findOneAndUpdate(
      { releaseId },
      update,
      { new: true, upsert: true },
    ).exec() as Promise<IReleaseNote>;
  },

  async deleteByReleaseId(releaseId: Types.ObjectId | string): Promise<void> {
    await ReleaseNoteModel.deleteOne({ releaseId }).exec();
  },
};
