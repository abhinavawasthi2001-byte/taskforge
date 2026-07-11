import { Types, type UpdateQuery } from 'mongoose';

import { VersionModel, type IVersion } from '@/models/version.model';

export const versionRepository = {
  create(data: Partial<IVersion>): Promise<IVersion> {
    return VersionModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IVersion | null> {
    return VersionModel.findById(id).exec();
  },

  findByProjectAndName(
    projectId: Types.ObjectId | string,
    name: string,
  ): Promise<IVersion | null> {
    return VersionModel.findOne({
      projectId,
      name: { $regex: `^${name.trim()}$`, $options: 'i' },
    }).exec();
  },

  listForProject(projectId: Types.ObjectId | string): Promise<IVersion[]> {
    return VersionModel.find({ projectId }).sort({ order: 1 }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IVersion>,
  ): Promise<IVersion | null> {
    return VersionModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await VersionModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForProject(projectId: Types.ObjectId | string): Promise<void> {
    await VersionModel.deleteMany({ projectId }).exec();
  },
};
