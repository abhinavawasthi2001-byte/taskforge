import { Types } from 'mongoose';

import { ApiTokenModel, type IApiToken } from '@/models/apiToken.model';

export const apiTokenRepository = {
  create(data: Partial<IApiToken>): Promise<IApiToken> {
    return ApiTokenModel.create(data);
  },

  findList(userId: Types.ObjectId | string): Promise<IApiToken[]> {
    return ApiTokenModel.find({ userId }).sort({ createdAt: -1 }).exec();
  },

  findByHash(tokenHash: string): Promise<IApiToken | null> {
    return ApiTokenModel.findOne({
      tokenHash,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    })
      .populate('userId')
      .exec();
  },

  async delete(id: Types.ObjectId | string): Promise<void> {
    await ApiTokenModel.deleteOne({ _id: id }).exec();
  },
};
