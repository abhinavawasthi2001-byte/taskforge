import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Server-side record of every issued refresh token, stored as a SHA-256
 * hash (a DB leak must not yield usable tokens). Rotation: each refresh
 * marks the old record used and issues a new one linked via
 * `replacedByTokenHash`; reuse of an already-used token is treated as
 * theft and revokes the whole session.
 */
export interface IRefreshToken extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  sessionId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  revokedAt: Date | null;
  replacedByTokenHash: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sessionId: { type: Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    replacedByTokenHash: { type: String, default: null },
  },
  { timestamps: true },
);

// Let MongoDB garbage-collect expired records automatically.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshTokenModel = model<IRefreshToken>('RefreshToken', refreshTokenSchema);
