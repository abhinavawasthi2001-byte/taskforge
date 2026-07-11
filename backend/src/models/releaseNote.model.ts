import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * 1:1 companion to `Release` — split out (rather than a field on
 * `Release` itself) for the same reason Phase 5 split `Issue.description`
 * conceptually from the issue's own profile fields: rich-text content is
 * large, edited independently, and has its own draft/publish lifecycle
 * (`isPublished`) distinct from the release's own `status`. Reuses
 * Phase 5's TipTap-JSON-plus-plain-text-extraction convention exactly
 * (`content`/`contentText`, mirroring `Issue.description`/`descriptionText`).
 */
export interface IReleaseNote extends Document<Types.ObjectId> {
  releaseId: Types.ObjectId;
  content: Record<string, unknown> | null;
  contentText: string;
  isPublished: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const releaseNoteSchema = new Schema<IReleaseNote>(
  {
    releaseId: { type: Schema.Types.ObjectId, ref: 'Release', required: true, unique: true },
    content: { type: Schema.Types.Mixed, default: null },
    contentText: { type: String, default: '', maxlength: 20_000 },
    isPublished: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const ReleaseNoteModel = model<IReleaseNote>('ReleaseNote', releaseNoteSchema);
