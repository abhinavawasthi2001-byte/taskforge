import { Schema, model, type Document, type Types } from 'mongoose';

import {
  DEFAULT_PROJECT_COLOR,
  ISSUE_TYPES,
  PROJECT_LIFECYCLE_STATUSES,
  PROJECT_VISIBILITIES,
  type IssueType,
  type ProjectLifecycleStatus,
  type ProjectVisibility,
} from '@/constants/project.constants';

export interface IProject extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  name: string;
  /** Short uppercase code (e.g. "WEB") issues will be numbered under (Phase 5) — unique per workspace, not globally. */
  key: string;
  slug: string;
  description: string;
  iconUrl: string | null;
  iconStorageKey: string | null;
  coverImageUrl: string | null;
  coverImageStorageKey: string | null;
  colorTheme: string;
  visibility: ProjectVisibility;
  status: ProjectLifecycleStatus;
  startDate: Date | null;
  endDate: Date | null;
  defaultAssigneeId: Types.ObjectId | null;
  defaultIssueType: IssueType;
  /** Denormalized for fast lookups; kept in sync with the ProjectMember whose role is 'owner'. */
  ownerId: Types.ObjectId;
  /** Which template (if any) seeded this project's initial labels/statuses/priorities — informational only. */
  templateKey: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    key: { type: String, required: true, uppercase: true, trim: true, maxlength: 10 },
    slug: { type: String, required: true, lowercase: true, trim: true, maxlength: 60 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    iconUrl: { type: String, default: null },
    iconStorageKey: { type: String, default: null },
    coverImageUrl: { type: String, default: null },
    coverImageStorageKey: { type: String, default: null },
    colorTheme: { type: String, default: DEFAULT_PROJECT_COLOR, trim: true, maxlength: 20 },
    visibility: { type: String, enum: PROJECT_VISIBILITIES, default: 'private' },
    status: { type: String, enum: PROJECT_LIFECYCLE_STATUSES, default: 'planning', index: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    defaultAssigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    defaultIssueType: { type: String, enum: ISSUE_TYPES, default: 'task' },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    templateKey: { type: String, default: null },
  },
  { timestamps: true },
);

// Key and slug are scoped to a workspace, not globally unique — two different workspaces can each have a "WEB" project.
projectSchema.index({ workspaceId: 1, key: 1 }, { unique: true });
projectSchema.index({ workspaceId: 1, slug: 1 }, { unique: true });
// Added in Phase 8 — substrate for Global Search's project lookup. The
// current implementation still matches via regex (search.repository.ts),
// mirroring Issue's own text-index-defined-but-regex-executed precedent
// (see issue.model.ts's index comment) rather than mixing `$text` for
// some entities and regex for others; this index is what a future move
// to `$text` would run against.
projectSchema.index({ name: 'text', description: 'text' });

export const ProjectModel = model<IProject>('Project', projectSchema);
