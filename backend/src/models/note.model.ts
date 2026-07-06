import { Schema, model, type Document, type Types } from 'mongoose';

export interface INote extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId | null; // Personal notes when null, workspace notes when set
  title: string;
  content: string; // Markdown text content
  isPinned: boolean;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const noteSchema = new Schema<INote>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    content: { type: String, default: '', trim: true },
    isPinned: { type: Boolean, default: false, index: true },
    color: { type: String, default: '#334155' },
  },
  { timestamps: true },
);

export const NoteModel = model<INote>('Note', noteSchema);
