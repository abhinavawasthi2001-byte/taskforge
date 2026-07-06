import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Saved filter presets per user per board.
 * `filterData` is a JSON blob matching the BoardFilterParams shape on the frontend.
 */
export interface IBoardFilter extends Document<Types.ObjectId> {
  boardId: Types.ObjectId;
  userId: Types.ObjectId;
  name: string;
  filterData: Record<string, unknown>;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const boardFilterSchema = new Schema<IBoardFilter>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    filterData: { type: Schema.Types.Mixed, default: {} },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true },
);

boardFilterSchema.index({ boardId: 1, userId: 1 });

export const BoardFilterModel = model<IBoardFilter>('BoardFilter', boardFilterSchema);
