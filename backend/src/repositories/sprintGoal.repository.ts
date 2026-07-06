import { Types } from 'mongoose';

import { SprintGoalModel, type ISprintGoal } from '@/models/sprintGoal.model';

export const sprintGoalRepository = {
  create(data: Partial<ISprintGoal>): Promise<ISprintGoal> {
    return SprintGoalModel.create(data);
  },

  findBySprint(sprintId: Types.ObjectId | string): Promise<ISprintGoal[]> {
    return SprintGoalModel.find({ sprintId }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: Partial<Pick<ISprintGoal, 'title' | 'isCompleted' | 'progressPercentage'>>,
  ): Promise<ISprintGoal | null> {
    return SprintGoalModel.findByIdAndUpdate(id, { $set: update }, { new: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await SprintGoalModel.deleteOne({ _id: id }).exec();
  },

  async deleteBySprint(sprintId: Types.ObjectId | string): Promise<void> {
    await SprintGoalModel.deleteMany({ sprintId }).exec();
  },
};
