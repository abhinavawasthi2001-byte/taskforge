import { Types } from 'mongoose';

import { SprintVelocityModel, type ISprintVelocity } from '@/models/sprintVelocity.model';

export const sprintVelocityRepository = {
  /** Written exactly once, at sprint completion — see the model's doc comment. Upsert guards against a double-complete race, not repeat writes. */
  upsert(data: Partial<ISprintVelocity>): Promise<ISprintVelocity> {
    return SprintVelocityModel.findOneAndUpdate(
      { sprintId: data.sprintId },
      { $set: data },
      { new: true, upsert: true },
    ).exec() as Promise<ISprintVelocity>;
  },

  findBySprintId(sprintId: Types.ObjectId | string): Promise<ISprintVelocity | null> {
    return SprintVelocityModel.findOne({ sprintId }).exec();
  },

  listForBoard(boardId: Types.ObjectId | string, limit: number): Promise<ISprintVelocity[]> {
    return SprintVelocityModel.find({ boardId }).sort({ completedAt: -1 }).limit(limit).exec();
  },

  async deleteAllForBoard(boardId: Types.ObjectId | string): Promise<void> {
    await SprintVelocityModel.deleteMany({ boardId }).exec();
  },

  async deleteBySprintId(sprintId: Types.ObjectId | string): Promise<void> {
    await SprintVelocityModel.deleteOne({ sprintId }).exec();
  },
};
