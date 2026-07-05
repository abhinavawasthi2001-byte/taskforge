import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * One record per signed-in device. The refresh-token chain for a device
 * points back at its session, so revoking a session (single-device
 * logout, "logout all", admin action) kills that device's ability to
 * refresh. Device metadata powers the "Active Devices" settings screen.
 */
export interface ISession extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  browser: string;
  os: string;
  ipAddress: string;
  location: string;
  lastActiveAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    browser: { type: String, default: 'Unknown' },
    os: { type: String, default: 'Unknown' },
    ipAddress: { type: String, default: '' },
    location: { type: String, default: 'Unknown' },
    lastActiveAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const SessionModel = model<ISession>('Session', sessionSchema);
