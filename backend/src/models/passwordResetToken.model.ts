import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Password-reset tokens, stored hashed, single-use (`usedAt`). One active
 * token per user — a new forgot-password request deletes prior tokens.
 */
export interface IPasswordResetToken extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const passwordResetTokenSchema = new Schema<IPasswordResetToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

passwordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordResetTokenModel = model<IPasswordResetToken>(
  'PasswordResetToken',
  passwordResetTokenSchema,
);
