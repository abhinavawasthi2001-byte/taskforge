import type { Types, UpdateQuery } from 'mongoose';

import { ProjectLabelModel, type IProjectLabel } from '@/models/projectLabel.model';

export const projectLabelRepository = {
  create(data: Partial<IProjectLabel>): Promise<IProjectLabel> {
    return ProjectLabelModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IProjectLabel | null> {
    return ProjectLabelModel.findById(id).exec();
  },

  findByProjectAndName(
    projectId: Types.ObjectId | string,
    name: string,
  ): Promise<IProjectLabel | null> {
    return ProjectLabelModel.findOne({
      projectId,
      name: { $regex: `^${name.trim()}$`, $options: 'i' },
    }).exec();
  },

  listForProject(projectId: Types.ObjectId | string): Promise<IProjectLabel[]> {
    return ProjectLabelModel.find({ projectId }).sort({ name: 1 }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IProjectLabel>,
  ): Promise<IProjectLabel | null> {
    return ProjectLabelModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ProjectLabelModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForProject(projectId: Types.ObjectId | string): Promise<void> {
    await ProjectLabelModel.deleteMany({ projectId }).exec();
  },

  async createMany(rows: Partial<IProjectLabel>[]): Promise<void> {
    if (rows.length === 0) return;
    await ProjectLabelModel.insertMany(rows);
  },
};
