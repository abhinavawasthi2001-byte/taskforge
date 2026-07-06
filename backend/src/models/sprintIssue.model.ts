import { Schema, model, type Document, type Types } from 'mongoose';

export interface ISprintIssue extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  issueId: Types.ObjectId;
  addedAt: Date;
  addedMidSprint: boolean;
  removedAt: Date | null;
  removedMidSprint: boolean;
  completedAt: Date | null;
  initialPoints: number | null;
  finalPoints: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const sprintIssueSchema = new Schema<ISprintIssue>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, index: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    addedAt: { type: Date, default: Date.now },
    addedMidSprint: { type: Boolean, default: false },
    removedAt: { type: Date, default: null },
    removedMidSprint: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    initialPoints: { type: Number, default: null },
    finalPoints: { type: Number, default: null },
  },
  { timestamps: true },
);

sprintIssueSchema.index({ sprintId: 1, issueId: 1 }, { unique: true });

export const SprintIssueModel = model<ISprintIssue>('SprintIssue', sprintIssueSchema);
