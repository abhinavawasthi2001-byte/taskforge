import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Email-verification tokens, stored hashed. One active token per user —
 * requesting a resend deletes prior tokens. TTL index removes expired
 * records automatically.
 */
export interface IVerificationToken extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const verificationTokenSchema = new Schema<IVerificationToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

verificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const VerificationTokenModel = model<IVerificationToken>(
  'VerificationToken',
  verificationTokenSchema,
);
