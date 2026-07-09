import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * "Version History" is a supersession chain, not a diff: re-uploading a
 * file under the same logical slot creates a NEW row with
 * `previousVersionId` pointing at the row it replaces and `isLatest`
 * flipped on the new row (and off the old one) — the same pragmatic
 * simplification Phase 4 used for storage, just applied to a chain
 * instead of a single slot. No content diffing, no thumbnail generation
 * (no image-processing dependency exists yet — see docs/phase-5-issues.md).
 */
export interface IIssueAttachment extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  fileName: string;
  fileUrl: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  previousVersionId: Types.ObjectId | null;
  isLatest: boolean;
  createdAt: Date;
}

const issueAttachmentSchema = new Schema<IIssueAttachment>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    fileUrl: { type: String, required: true },
    storageKey: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    previousVersionId: { type: Schema.Types.ObjectId, ref: 'IssueAttachment', default: null },
    isLatest: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

issueAttachmentSchema.index({ issueId: 1, isLatest: 1, _id: -1 });

export const IssueAttachmentModel = model<IIssueAttachment>(
  'IssueAttachment',
  issueAttachmentSchema,
);
