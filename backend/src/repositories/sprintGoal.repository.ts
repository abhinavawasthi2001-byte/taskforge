import { Types, type UpdateQuery } from 'mongoose';

import { SprintGoalModel, type ISprintGoal } from '@/models/sprintGoal.model';

export const sprintGoalRepository = {
  create(data: Partial<ISprintGoal>): Promise<ISprintGoal> {
    return SprintGoalModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<ISprintGoal | null> {
    return SprintGoalModel.findById(id).exec();
  },

  listForSprint(sprintId: Types.ObjectId | string): Promise<ISprintGoal[]> {
    return SprintGoalModel.find({ sprintId }).sort({ order: 1 }).exec();
  },

  countForSprint(sprintId: Types.ObjectId | string): Promise<number> {
    return SprintGoalModel.countDocuments({ sprintId }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<ISprintGoal>,
  ): Promise<ISprintGoal | null> {
    return SprintGoalModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await SprintGoalModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForSprint(sprintId: Types.ObjectId | string): Promise<void> {
    await SprintGoalModel.deleteMany({ sprintId }).exec();
  },
};
