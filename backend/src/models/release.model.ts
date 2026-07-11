import { Schema, model, type Document, type Types } from 'mongoose';

import { RELEASE_STATUSES, type ReleaseStatus } from '@/constants/sprint.constants';

/** A project-scoped shippable milestone — issues attach to it via the separate `ReleaseIssue` join (see that model's doc comment for why `Issue.fixVersion` itself stays untouched free text). */
export interface IRelease extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  /** Free-form version string (e.g. "v1.2.0") — deliberately not parsed/validated as strict semver, since real-world release names ("2026.07-hotfix") don't always fit that mold. */
  version: string;
  description: string;
  targetDate: Date | null;
  releasedAt: Date | null;
  status: ReleaseStatus;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const releaseSchema = new Schema<IRelease>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    version: { type: String, required: true, trim: true, maxlength: 50 },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    targetDate: { type: Date, default: null },
    releasedAt: { type: Date, default: null },
    status: { type: String, enum: RELEASE_STATUSES, default: 'upcoming', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

releaseSchema.index({ projectId: 1, status: 1, targetDate: 1 });
// Added in Phase 8 — see project.model.ts's identical comment on why this sits alongside, not instead of, the current regex-based search.
releaseSchema.index({ name: 'text', version: 'text' });

export const ReleaseModel = model<IRelease>('Release', releaseSchema);
