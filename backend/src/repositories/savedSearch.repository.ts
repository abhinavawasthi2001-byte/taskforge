import { Types, type UpdateQuery } from 'mongoose';

import { SavedSearchModel, type ISavedSearch } from '@/models/savedSearch.model';

export const savedSearchRepository = {
  create(data: Partial<ISavedSearch>): Promise<ISavedSearch> {
    return SavedSearchModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<ISavedSearch | null> {
    return SavedSearchModel.findById(id).exec();
  },

  findList(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string): Promise<ISavedSearch[]> {
    return SavedSearchModel.find({
      workspaceId,
      $or: [{ userId }, { isPublic: true }],
    })
      .sort({ createdAt: -1 })
      .exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<ISavedSearch>): Promise<ISavedSearch | null> {
    return SavedSearchModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await SavedSearchModel.deleteOne({ _id: id }).exec();
  },
};
