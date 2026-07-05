import type { Types } from 'mongoose';

import {
  PasswordResetTokenModel,
  type IPasswordResetToken,
} from '@/models/passwordResetToken.model';
import { RefreshTokenModel, type IRefreshToken } from '@/models/refreshToken.model';
import { VerificationTokenModel, type IVerificationToken } from '@/models/verificationToken.model';

export const refreshTokenRepository = {
  create(data: {
    userId: Types.ObjectId;
    sessionId: Types.ObjectId;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<IRefreshToken> {
    return RefreshTokenModel.create(data);
  },

  findByTokenHash(tokenHash: string): Promise<IRefreshToken | null> {
    return RefreshTokenModel.findOne({ tokenHash }).exec();
  },

  async markUsed(id: Types.ObjectId, replacedByTokenHash: string): Promise<void> {
    await RefreshTokenModel.updateOne(
      { _id: id },
      { usedAt: new Date(), replacedByTokenHash },
    ).exec();
  },

  async revokeBySession(sessionId: Types.ObjectId | string): Promise<void> {
    await RefreshTokenModel.updateMany(
      { sessionId, revokedAt: null },
      { revokedAt: new Date() },
    ).exec();
  },

  async revokeAllForUser(userId: Types.ObjectId | string): Promise<void> {
    await RefreshTokenModel.updateMany(
      { userId, revokedAt: null },
      { revokedAt: new Date() },
    ).exec();
  },
};

export const verificationTokenRepository = {
  async replaceForUser(
    userId: Types.ObjectId,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<IVerificationToken> {
    await VerificationTokenModel.deleteMany({ userId }).exec();
    return VerificationTokenModel.create({ userId, tokenHash, expiresAt });
  },

  findValidByTokenHash(tokenHash: string): Promise<IVerificationToken | null> {
    return VerificationTokenModel.findOne({ tokenHash, expiresAt: { $gt: new Date() } }).exec();
  },

  async deleteForUser(userId: Types.ObjectId): Promise<void> {
    await VerificationTokenModel.deleteMany({ userId }).exec();
  },
};

export const passwordResetTokenRepository = {
  async replaceForUser(
    userId: Types.ObjectId,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<IPasswordResetToken> {
    await PasswordResetTokenModel.deleteMany({ userId }).exec();
    return PasswordResetTokenModel.create({ userId, tokenHash, expiresAt });
  },

  findValidByTokenHash(tokenHash: string): Promise<IPasswordResetToken | null> {
    return PasswordResetTokenModel.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    }).exec();
  },

  async markUsed(id: Types.ObjectId): Promise<void> {
    await PasswordResetTokenModel.updateOne({ _id: id }, { usedAt: new Date() }).exec();
  },
};
