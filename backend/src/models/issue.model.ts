import { Schema, model, type Document, type Types } from 'mongoose';

import { ISSUE_TYPES, type IssueType } from '@/constants/project.constants';

export interface IIssue extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  key: string;
  number: number;
  title: string;
  description: string;
  issueType: IssueType;
  priorityId: Types.ObjectId;
  statusId: Types.ObjectId;
  assigneeId: Types.ObjectId | null;
  reporterId: Types.ObjectId;
  sprintId: Types.ObjectId | null;
  epicId: Types.ObjectId | null;
  parentId: Types.ObjectId | null;
  storyPoints: number | null;
  originalEstimate: number | null; // in minutes
  remainingEstimate: number | null; // in minutes
  startDate: Date | null;
  dueDate: Date | null;
  completedAt: Date | null;
  labels: Types.ObjectId[];
  environment: string | null;
  version: string | null;
  fixVersion: string | null;
  severity: 'lowest' | 'low' | 'medium' | 'high' | 'critical' | null;
  reproducibility: 'always' | 'sometimes' | 'rarely' | 'never' | null;
  customFields: Map<string, any>;
  isArchived: boolean;
  activeTimerStartedAt: Date | null;
  activeTimerUserId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const issueSchema = new Schema<IIssue>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    key: { type: String, required: true, unique: true, index: true },
    number: { type: Number, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '' },
    issueType: { type: String, enum: ISSUE_TYPES, required: true, index: true },
    priorityId: { type: Schema.Types.ObjectId, ref: 'ProjectPriority', required: true, index: true },
    statusId: { type: Schema.Types.ObjectId, ref: 'ProjectStatus', required: true, index: true },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', default: null, index: true },
    epicId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null, index: true },
    parentId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null, index: true },
    storyPoints: { type: Number, default: null },
    originalEstimate: { type: Number, default: null },
    remainingEstimate: { type: Number, default: null },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    labels: [{ type: Schema.Types.ObjectId, ref: 'ProjectLabel', index: true }],
    environment: { type: String, default: null, trim: true, maxlength: 100 },
    version: { type: String, default: null, trim: true, maxlength: 50 },
    fixVersion: { type: String, default: null, trim: true, maxlength: 50 },
    severity: {
      type: String,
      enum: ['lowest', 'low', 'medium', 'high', 'critical', null],
      default: null,
    },
    reproducibility: {
      type: String,
      enum: ['always', 'sometimes', 'rarely', 'never', null],
      default: null,
    },
    customFields: { type: Map, of: Schema.Types.Mixed, default: {} },
    isArchived: { type: Boolean, default: false, index: true },
    activeTimerStartedAt: { type: Date, default: null },
    activeTimerUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

// Unique scoped key lookup
issueSchema.index({ projectId: 1, key: 1 }, { unique: true });
// Workspace-wide issue query pagination index
issueSchema.index({ workspaceId: 1, number: -1 });
// Project-wide filtering pagination index
issueSchema.index({ projectId: 1, number: -1 });

export const IssueModel = model<IIssue>('Issue', issueSchema);
