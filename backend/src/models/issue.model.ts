import { Schema, model, type Document, type Types } from 'mongoose';

import {
  ISSUE_REPRODUCIBILITIES,
  ISSUE_SEVERITIES,
  type IssueReproducibility,
  type IssueSeverity,
} from '@/constants/issue.constants';
import { ISSUE_TYPES, type IssueType } from '@/constants/project.constants';

/**
 * The heart of TaskForge. `statusId`/`priorityId`/`labelIds` are foreign
 * keys into the OWNING project's own `ProjectStatus`/`ProjectPriority`/
 * `ProjectLabel` rows (Phase 4) rather than fixed enums — each project
 * customizes its own workflow, exactly what those Phase 4 models exist
 * for. `epicId` and `parentIssueId` both point at other `Issue` documents
 * (an Epic is just an Issue with `type: 'epic'`, not a separate
 * collection — see docs/phase-5-issues.md). `sprintId` is a fast
 * "current sprint" pointer only (kept in sync by `sprint.service.ts`)
 * — the authoritative, timestamped membership history (when an issue
 * was added/removed, its story points at commit time) lives in the
 * separate `SprintIssue` model Phase 7 introduces, exactly the same
 * "denormalized current-state FK + separate history log" split Phase 6
 * used for `Issue.statusId` vs `BoardIssuePosition`. See
 * docs/phase-7-sprints.md.
 */
export interface IIssue extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  /** Human-readable id, e.g. "WEB-125" — `<Project.key>-<sequenceNumber>`. Re-minted under the destination project's own counter on `move` (see issue.service.ts#move), same as Jira — the old key is simply vacated. */
  key: string;
  sequenceNumber: number;
  title: string;
  /** TipTap ProseMirror JSON document. */
  description: Record<string, unknown> | null;
  /** Plain-text extraction of `description`, kept in sync on every write — powers regex search without parsing rich-text JSON per row. */
  descriptionText: string;
  type: IssueType;
  statusId: Types.ObjectId;
  priorityId: Types.ObjectId | null;
  assigneeId: Types.ObjectId | null;
  reporterId: Types.ObjectId;
  sprintId: Types.ObjectId | null;
  epicId: Types.ObjectId | null;
  parentIssueId: Types.ObjectId | null;
  labelIds: Types.ObjectId[];
  storyPoints: number | null;
  originalEstimateMinutes: number | null;
  remainingEstimateMinutes: number | null;
  startDate: Date | null;
  dueDate: Date | null;
  completedAt: Date | null;
  environment: string;
  version: string;
  fixVersion: string;
  severity: IssueSeverity | null;
  reproducibility: IssueReproducibility | null;
  customFields: Record<string, unknown>;
  /** Denormalized counters — avoid an aggregation join on every list-view render. Kept in sync by the owning services (issueComment/issueAttachment/issueWatcher/issue.service#createSubtask). */
  commentCount: number;
  attachmentCount: number;
  watcherCount: number;
  subtaskCount: number;
  isArchived: boolean;
  archivedAt: Date | null;
  isMerged: boolean;
  mergedIntoIssueId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const issueSchema = new Schema<IIssue>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    key: { type: String, required: true, uppercase: true, trim: true },
    sequenceNumber: { type: Number, required: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: Schema.Types.Mixed, default: null },
    descriptionText: { type: String, default: '', maxlength: 20_000 },
    type: { type: String, enum: ISSUE_TYPES, required: true, index: true },
    statusId: { type: Schema.Types.ObjectId, ref: 'ProjectStatus', required: true, index: true },
    priorityId: { type: Schema.Types.ObjectId, ref: 'ProjectPriority', default: null },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', default: null, index: true },
    epicId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null, index: true },
    parentIssueId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null, index: true },
    labelIds: { type: [Schema.Types.ObjectId], ref: 'ProjectLabel', default: [] },
    storyPoints: { type: Number, default: null, min: 0 },
    originalEstimateMinutes: { type: Number, default: null, min: 0 },
    remainingEstimateMinutes: { type: Number, default: null, min: 0 },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null, index: true },
    completedAt: { type: Date, default: null },
    environment: { type: String, default: '', trim: true, maxlength: 100 },
    version: { type: String, default: '', trim: true, maxlength: 50 },
    fixVersion: { type: String, default: '', trim: true, maxlength: 50 },
    severity: { type: String, enum: ISSUE_SEVERITIES, default: null },
    reproducibility: { type: String, enum: ISSUE_REPRODUCIBILITIES, default: null },
    customFields: { type: Schema.Types.Mixed, default: {} },
    commentCount: { type: Number, default: 0 },
    attachmentCount: { type: Number, default: 0 },
    watcherCount: { type: Number, default: 0 },
    subtaskCount: { type: Number, default: 0 },
    isArchived: { type: Boolean, default: false, index: true },
    archivedAt: { type: Date, default: null },
    isMerged: { type: Boolean, default: false },
    mergedIntoIssueId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null },
  },
  { timestamps: true },
);

// The issue key is unique per project (moving an issue keeps its original key — see issue.service.ts#move).
issueSchema.index({ projectId: 1, key: 1 }, { unique: true });
// Powers the default project issue list (non-archived, newest first).
issueSchema.index({ projectId: 1, isArchived: 1, _id: -1 });
// Powers "My Issues" / "Assigned to me" filters across the whole workspace.
issueSchema.index({ workspaceId: 1, assigneeId: 1, isArchived: 1 });
issueSchema.index({ workspaceId: 1, reporterId: 1, isArchived: 1 });
// Text index for title/description search (also see the regex fallback in issue.repository.ts for short queries).
issueSchema.index({ title: 'text', descriptionText: 'text' });

export const IssueModel = model<IIssue>('Issue', issueSchema);
