import { Types, type UpdateQuery } from 'mongoose';

import { ReleaseModel, type IRelease } from '@/models/release.model';

export const releaseRepository = {
  create(data: Partial<IRelease>): Promise<IRelease> {
    return ReleaseModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IRelease | null> {
    return ReleaseModel.findById(id).populate('versionId').exec();
  },

  findByProject(projectId: Types.ObjectId | string): Promise<IRelease[]> {
    return ReleaseModel.find({ projectId })
      .populate('versionId')
      .sort({ targetDate: -1 })
      .exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IRelease>): Promise<IRelease | null> {
    return ReleaseModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ReleaseModel.deleteOne({ _id: id }).exec();
  },
};
