import type { Types, UpdateQuery } from 'mongoose';

import { ProjectPriorityModel, type IProjectPriority } from '@/models/projectPriority.model';

export const projectPriorityRepository = {
  create(data: Partial<IProjectPriority>): Promise<IProjectPriority> {
    return ProjectPriorityModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IProjectPriority | null> {
    return ProjectPriorityModel.findById(id).exec();
  },

  listForProject(projectId: Types.ObjectId | string): Promise<IProjectPriority[]> {
    return ProjectPriorityModel.find({ projectId }).sort({ order: 1 }).exec();
  },

  /** Added in Phase 8 — see `projectStatusRepository.listForProjects`'s doc comment for why. */
  listForProjects(projectIds: (Types.ObjectId | string)[]): Promise<IProjectPriority[]> {
    return ProjectPriorityModel.find({ projectId: { $in: projectIds } }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IProjectPriority>,
  ): Promise<IProjectPriority | null> {
    return ProjectPriorityModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ProjectPriorityModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForProject(projectId: Types.ObjectId | string): Promise<void> {
    await ProjectPriorityModel.deleteMany({ projectId }).exec();
  },

  async createMany(rows: Partial<IProjectPriority>[]): Promise<void> {
    if (rows.length === 0) return;
    await ProjectPriorityModel.insertMany(rows);
  },
};
