import { Schema, model, type Document, type Types } from 'mongoose';

export interface IScheduledReport extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  reportId: Types.ObjectId;
  userId: Types.ObjectId; // Creator
  schedule: 'daily' | 'weekly' | 'monthly';
  recipients: string[];
  lastRun: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const scheduledReportSchema = new Schema<IScheduledReport>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    schedule: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      required: true,
      index: true,
    },
    recipients: [{ type: String, required: true, trim: true }],
    lastRun: { type: Date, default: null },
  },
  { timestamps: true },
);

export const ScheduledReportModel = model<IScheduledReport>('ScheduledReport', scheduledReportSchema);
