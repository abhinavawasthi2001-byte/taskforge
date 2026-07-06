import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIssueAttachment extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  commentId: Types.ObjectId | null;
  uploaderId: Types.ObjectId;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  fileUrl: string;
  storageKey: string;
  version: number;
  originalAttachmentId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const issueAttachmentSchema = new Schema<IIssueAttachment>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    commentId: { type: Schema.Types.ObjectId, ref: 'IssueComment', default: null, index: true },
    uploaderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    filename: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    fileUrl: { type: String, required: true },
    storageKey: { type: String, required: true },
    version: { type: Number, default: 1 },
    originalAttachmentId: { type: Schema.Types.ObjectId, ref: 'IssueAttachment', default: null },
  },
  { timestamps: true },
);

export const IssueAttachmentModel = model<IIssueAttachment>('IssueAttachment', issueAttachmentSchema);
