import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIssueActivity extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  action: string; // e.g. 'issue.created', 'comment.added', etc.
  metadata: Record<string, any>;
  createdAt: Date;
}

const issueActivitySchema = new Schema<IIssueActivity>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const IssueActivityModel = model<IIssueActivity>('IssueActivity', issueActivitySchema);
