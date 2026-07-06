import { Types } from 'mongoose';

import { SprintRetrospectiveModel, type ISprintRetrospective } from '@/models/sprintRetrospective.model';

export const sprintRetrospectiveRepository = {
  create(data: Partial<ISprintRetrospective>): Promise<ISprintRetrospective> {
    return SprintRetrospectiveModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<ISprintRetrospective | null> {
    return SprintRetrospectiveModel.findById(id).exec();
  },

  findBySprint(sprintId: Types.ObjectId | string): Promise<ISprintRetrospective[]> {
    return SprintRetrospectiveModel.find({ sprintId })
      .populate('userId', 'firstName lastName username avatarUrl')
      .sort({ createdAt: 1 })
      .exec();
  },

  async vote(id: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<ISprintRetrospective | null> {
    const item = await SprintRetrospectiveModel.findById(id).exec();
    if (!item) return null;

    const userObjId = new Types.ObjectId(userId);
    const hasVoted = item.votes.some((v) => v.equals(userObjId));

    const update = hasVoted
      ? { $pull: { votes: userObjId } }
      : { $addToSet: { votes: userObjId } };

    return SprintRetrospectiveModel.findByIdAndUpdate(id, update, { new: true }).exec();
  },

  async addComment(
    id: Types.ObjectId | string,
    comment: {
      userId: Types.ObjectId | string;
      username: string;
      avatarUrl: string | null;
      content: string;
    },
  ): Promise<ISprintRetrospective | null> {
    return SprintRetrospectiveModel.findByIdAndUpdate(
      id,
      {
        $push: {
          comments: {
            userId: new Types.ObjectId(comment.userId),
            username: comment.username,
            avatarUrl: comment.avatarUrl,
            content: comment.content,
            createdAt: new Date(),
          },
        },
      },
      { new: true },
    ).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await SprintRetrospectiveModel.deleteOne({ _id: id }).exec();
  },

  async deleteBySprint(sprintId: Types.ObjectId | string): Promise<void> {
    await SprintRetrospectiveModel.deleteMany({ sprintId }).exec();
  },
};
