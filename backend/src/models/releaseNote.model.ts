import { Schema, model, type Document, type Types } from 'mongoose';

export interface IReleaseNote extends Document<Types.ObjectId> {
  releaseId: Types.ObjectId;
  content: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const releaseNoteSchema = new Schema<IReleaseNote>(
  {
    releaseId: { type: Schema.Types.ObjectId, ref: 'Release', required: true, unique: true },
    content: { type: String, required: true },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const ReleaseNoteModel = model<IReleaseNote>('ReleaseNote', releaseNoteSchema);
