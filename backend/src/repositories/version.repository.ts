import { Types, type UpdateQuery } from 'mongoose';

import { VersionModel, type IVersion } from '@/models/version.model';

export const versionRepository = {
  create(data: Partial<IVersion>): Promise<IVersion> {
    return VersionModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IVersion | null> {
    return VersionModel.findById(id).exec();
  },

  findByProject(projectId: Types.ObjectId | string): Promise<IVersion[]> {
    return VersionModel.find({ projectId }).sort({ releaseDate: -1, name: -1 }).exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IVersion>): Promise<IVersion | null> {
    return VersionModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await VersionModel.deleteOne({ _id: id }).exec();
  },
};
