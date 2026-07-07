import { Schema, model, type Document, type Types } from 'mongoose';

export interface IPresence extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  status: 'online' | 'offline' | 'away';
  currentIssueId: Types.ObjectId | null;
  currentProjectId: Types.ObjectId | null;
  lastSeen: Date;
  createdAt: Date;
  updatedAt: Date;
}

const presenceSchema = new Schema<IPresence>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true, unique: true },
    status: { type: String, enum: ['online', 'offline', 'away'], default: 'offline', index: true },
    currentIssueId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null },
    currentProjectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    lastSeen: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const PresenceModel = model<IPresence>('Presence', presenceSchema);
