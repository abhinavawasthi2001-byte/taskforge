import type { Types, UpdateQuery } from 'mongoose';

import { ProjectStatusModel, type IProjectStatus } from '@/models/projectStatus.model';

export const projectStatusRepository = {
  create(data: Partial<IProjectStatus>): Promise<IProjectStatus> {
    return ProjectStatusModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IProjectStatus | null> {
    return ProjectStatusModel.findById(id).exec();
  },

  listForProject(projectId: Types.ObjectId | string): Promise<IProjectStatus[]> {
    return ProjectStatusModel.find({ projectId }).sort({ order: 1 }).exec();
  },

  countForProject(projectId: Types.ObjectId | string): Promise<number> {
    return ProjectStatusModel.countDocuments({ projectId }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IProjectStatus>,
  ): Promise<IProjectStatus | null> {
    return ProjectStatusModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ProjectStatusModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForProject(projectId: Types.ObjectId | string): Promise<void> {
    await ProjectStatusModel.deleteMany({ projectId }).exec();
  },

  async createMany(rows: Partial<IProjectStatus>[]): Promise<void> {
    if (rows.length === 0) return;
    await ProjectStatusModel.insertMany(rows);
  },
};
