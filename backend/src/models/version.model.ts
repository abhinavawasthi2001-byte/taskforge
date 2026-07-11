import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Project-scoped "Fix Version"/"Affected Version" taxonomy — structurally
 * identical to Phase 4's `ProjectLabel`/`ProjectStatus` (a per-project
 * customizable list). Deliberately NOT wired as a hard FK replacement for
 * `Issue.version`/`Issue.fixVersion` (Phase 5's free-text fields) —
 * changing those fields' TYPE would be a breaking schema migration of a
 * previous phase. Instead this is a new, independent list the frontend
 * autocompletes those free-text fields against; the two systems coexist
 * rather than one replacing the other. See docs/phase-7-sprints.md.
 */
export interface IVersion extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  name: string;
  description: string;
  releaseId: Types.ObjectId | null;
  isReleased: boolean;
  releaseDate: Date | null;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const versionSchema = new Schema<IVersion>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    releaseId: { type: Schema.Types.ObjectId, ref: 'Release', default: null },
    isReleased: { type: Boolean, default: false },
    releaseDate: { type: Date, default: null },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

versionSchema.index({ projectId: 1, name: 1 }, { unique: true });
versionSchema.index({ projectId: 1, order: 1 });

export const VersionModel = model<IVersion>('Version', versionSchema);
