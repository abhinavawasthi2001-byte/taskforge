import { Types } from 'mongoose';

import { SprintVelocityModel, type ISprintVelocity } from '@/models/sprintVelocity.model';

export const sprintVelocityRepository = {
  async save(data: {
    projectId: Types.ObjectId | string;
    sprintId: Types.ObjectId | string;
    committedPoints: number;
    completedPoints: number;
  }): Promise<ISprintVelocity> {
    return SprintVelocityModel.findOneAndUpdate(
      { sprintId: data.sprintId },
      {
        $set: {
          projectId: data.projectId,
          committedPoints: data.committedPoints,
          completedPoints: data.completedPoints,
        },
      },
      { upsert: true, new: true },
    ).exec() as Promise<ISprintVelocity>;
  },

  findByProject(projectId: Types.ObjectId | string): Promise<ISprintVelocity[]> {
    return SprintVelocityModel.find({ projectId })
      .populate('sprintId', 'name startDate endDate')
      .exec();
  },

  async deleteBySprint(sprintId: Types.ObjectId | string): Promise<void> {
    await SprintVelocityModel.deleteOne({ sprintId }).exec();
  },
};
