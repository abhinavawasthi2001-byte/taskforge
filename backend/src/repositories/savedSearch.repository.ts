import { Types, type UpdateQuery } from 'mongoose';

import { SavedSearchModel, type ISavedSearch } from '@/models/savedSearch.model';

export const savedSearchRepository = {
  create(data: Partial<ISavedSearch>): Promise<ISavedSearch> {
    return SavedSearchModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<ISavedSearch | null> {
    return SavedSearchModel.findById(id).exec();
  },

  listMine(workspaceId: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<ISavedSearch[]> {
    return SavedSearchModel.find({ workspaceId, userId }).sort({ order: 1, _id: -1 }).exec();
  },

  /** Every OTHER member's `workspace`-visibility saved search — "Shared with me" section. */
  listSharedInWorkspace(
    workspaceId: Types.ObjectId | string,
    excludingUserId: Types.ObjectId | string,
  ): Promise<ISavedSearch[]> {
    return SavedSearchModel.find({
      workspaceId,
      visibility: 'workspace',
      userId: { $ne: excludingUserId },
    })
      .sort({ _id: -1 })
      .exec();
  },

  countMine(workspaceId: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<number> {
    return SavedSearchModel.countDocuments({ workspaceId, userId }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<ISavedSearch>,
  ): Promise<ISavedSearch | null> {
    return SavedSearchModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await SavedSearchModel.deleteOne({ _id: id }).exec();
  },
};
