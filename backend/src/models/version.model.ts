import { Schema, model, type Document, type Types } from 'mongoose';

export const VERSION_STATUSES = ['unreleased', 'released', 'archived'] as const;
export type VersionStatus = (typeof VERSION_STATUSES)[number];

export interface IVersion extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  name: string; // semver e.g. "1.0.0"
  description: string;
  status: VersionStatus;
  startDate: Date | null;
  releaseDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const versionSchema = new Schema<IVersion>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 30 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    status: { type: String, enum: VERSION_STATUSES, default: 'unreleased', index: true },
    startDate: { type: Date, default: null },
    releaseDate: { type: Date, default: null },
  },
  { timestamps: true },
);

// Semantic versions must be unique per project
versionSchema.index({ projectId: 1, name: 1 }, { unique: true });

export const VersionModel = model<IVersion>('Version', versionSchema);
