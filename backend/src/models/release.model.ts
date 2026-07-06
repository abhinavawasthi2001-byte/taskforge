import { Schema, model, type Document, type Types } from 'mongoose';

export const RELEASE_STATUSES = ['upcoming', 'released', 'cancelled'] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

export interface IRelease extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  versionId: Types.ObjectId | null;
  name: string;
  description: string;
  targetDate: Date | null;
  releasedAt: Date | null;
  status: ReleaseStatus;
  createdAt: Date;
  updatedAt: Date;
}

const releaseSchema = new Schema<IRelease>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    versionId: { type: Schema.Types.ObjectId, ref: 'Version', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 1000 },
    targetDate: { type: Date, default: null },
    releasedAt: { type: Date, default: null },
    status: { type: String, enum: RELEASE_STATUSES, default: 'upcoming', index: true },
  },
  { timestamps: true },
);

export const ReleaseModel = model<IRelease>('Release', releaseSchema);
