import type { Types, UpdateQuery } from 'mongoose';

import { UserModel, type IUser } from '@/models/user.model';

/**
 * All User persistence goes through here — services never import the
 * Mongoose model directly, so query shapes (and the `+passwordHash`
 * select dance) live in exactly one place.
 */
export const userRepository = {
  create(data: Partial<IUser>): Promise<IUser> {
    return UserModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IUser | null> {
    return UserModel.findById(id).exec();
  },

  findByEmail(email: string): Promise<IUser | null> {
    return UserModel.findOne({ email: email.toLowerCase() }).exec();
  },

  findByUsername(username: string): Promise<IUser | null> {
    return UserModel.findOne({ username: username.toLowerCase() }).exec();
  },

  /** Login lookup: accepts email or username, includes the password hash. */
  findForLogin(identifier: string): Promise<IUser | null> {
    const normalized = identifier.toLowerCase();
    return UserModel.findOne({ $or: [{ email: normalized }, { username: normalized }] })
      .select('+passwordHash')
      .exec();
  },

  findByIdWithPassword(id: Types.ObjectId | string): Promise<IUser | null> {
    return UserModel.findById(id).select('+passwordHash').exec();
  },

  /** Batch lookup — added in Phase 5 so issue.service.ts can resolve a page of issues' assignee/reporter summaries in one query instead of N. */
  findManyByIds(ids: Array<Types.ObjectId | string>): Promise<IUser[]> {
    return UserModel.find({ _id: { $in: ids } }).exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IUser>): Promise<IUser | null> {
    return UserModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },
};
