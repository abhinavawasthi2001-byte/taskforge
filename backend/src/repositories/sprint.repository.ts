import { Types, type UpdateQuery } from 'mongoose';

import { SprintModel, type ISprint } from '@/models/sprint.model';

export const sprintRepository = {
  create(data: Partial<ISprint>): Promise<ISprint> {
    return SprintModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<ISprint | null> {
    return SprintModel.findById(id).exec();
  },

  findByProject(projectId: Types.ObjectId | string): Promise<ISprint[]> {
    return SprintModel.find({ projectId, isArchived: false })
      .sort({ createdAt: -1 })
      .exec();
  },

  findActiveSprint(projectId: Types.ObjectId | string): Promise<ISprint | null> {
    return SprintModel.findOne({ projectId, status: 'active', isArchived: false }).exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<ISprint>): Promise<ISprint | null> {
    return SprintModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await SprintModel.deleteOne({ _id: id }).exec();
  },
};
