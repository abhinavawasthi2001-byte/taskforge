import { Schema, model, type Document, type Types } from 'mongoose';

import { ISSUE_TIME_LOG_TYPES, type IssueTimeLogType } from '@/constants/issue.constants';

/**
 * `manual` entries carry `minutes`/`loggedAt` directly (the user typing
 * "logged 2h yesterday"). `timer` entries start with `stoppedAt: null`
 * and `minutes: null`; stopping the timer computes and freezes `minutes`
 * — see `issueTimeLog.service.ts`. "Pause" ends the running segment
 * (stop) and a later "Start" begins a NEW segment/row rather than
 * resuming this one — total logged time is the sum of every row, so a
 * paused-and-resumed session is just two timer rows plus whatever manual
 * entries exist. Only one row per (issue, user) may have `stoppedAt: null`
 * at a time — enforced in the service, not the schema.
 */
export interface IIssueTimeLog extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  userId: Types.ObjectId;
  type: IssueTimeLogType;
  minutes: number | null;
  startedAt: Date | null;
  stoppedAt: Date | null;
  description: string;
  loggedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const issueTimeLogSchema = new Schema<IIssueTimeLog>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ISSUE_TIME_LOG_TYPES, required: true },
    minutes: { type: Number, default: null, min: 0 },
    startedAt: { type: Date, default: null },
    stoppedAt: { type: Date, default: null },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    loggedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

issueTimeLogSchema.index({ issueId: 1, _id: -1 });
// Finds "is there already a running timer for this user on this issue" without a table scan.
issueTimeLogSchema.index({ issueId: 1, userId: 1, stoppedAt: 1 });

export const IssueTimeLogModel = model<IIssueTimeLog>('IssueTimeLog', issueTimeLogSchema);
