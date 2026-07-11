import { Types } from 'mongoose';

import type { RetrospectiveItemCategory } from '@/constants/sprint.constants';
import {
  SprintRetrospectiveModel,
  type ISprintRetrospective,
} from '@/models/sprintRetrospective.model';

export const sprintRetrospectiveRepository = {
  findBySprintId(sprintId: Types.ObjectId | string): Promise<ISprintRetrospective | null> {
    return SprintRetrospectiveModel.findOne({ sprintId }).exec();
  },

  /** Creates the 1:1 retrospective doc for a sprint the first time anyone opens it — see `sprint.service.ts#getOrCreateRetrospective`. */
  create(data: Partial<ISprintRetrospective>): Promise<ISprintRetrospective> {
    return SprintRetrospectiveModel.create(data);
  },

  setAnonymous(
    sprintId: Types.ObjectId | string,
    isAnonymous: boolean,
  ): Promise<ISprintRetrospective | null> {
    return SprintRetrospectiveModel.findOneAndUpdate(
      { sprintId },
      { $set: { isAnonymous } },
      { new: true },
    ).exec();
  },

  addItem(
    sprintId: Types.ObjectId | string,
    item: { category: RetrospectiveItemCategory; text: string; authorId: Types.ObjectId },
  ): Promise<ISprintRetrospective | null> {
    return SprintRetrospectiveModel.findOneAndUpdate(
      { sprintId },
      { $push: { items: item } },
      { new: true },
    ).exec();
  },

  removeItem(
    sprintId: Types.ObjectId | string,
    itemId: Types.ObjectId | string,
  ): Promise<ISprintRetrospective | null> {
    return SprintRetrospectiveModel.findOneAndUpdate(
      { sprintId },
      { $pull: { items: { _id: itemId } } },
      { new: true },
    ).exec();
  },

  setItemActionDone(
    sprintId: Types.ObjectId | string,
    itemId: Types.ObjectId | string,
    isActionDone: boolean,
  ): Promise<ISprintRetrospective | null> {
    return SprintRetrospectiveModel.findOneAndUpdate(
      { sprintId, 'items._id': itemId },
      { $set: { 'items.$.isActionDone': isActionDone } },
      { new: true },
    ).exec();
  },

  toggleVote(
    sprintId: Types.ObjectId | string,
    itemId: Types.ObjectId | string,
    userId: Types.ObjectId,
    hasVoted: boolean,
  ): Promise<ISprintRetrospective | null> {
    return SprintRetrospectiveModel.findOneAndUpdate(
      { sprintId, 'items._id': itemId },
      hasVoted
        ? { $pull: { 'items.$.voterIds': userId } }
        : { $addToSet: { 'items.$.voterIds': userId } },
      { new: true },
    ).exec();
  },

  async deleteAllForBoard(sprintIds: (Types.ObjectId | string)[]): Promise<void> {
    await SprintRetrospectiveModel.deleteMany({ sprintId: { $in: sprintIds } }).exec();
  },
};
