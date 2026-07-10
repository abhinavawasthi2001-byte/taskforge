import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * A saved filter combination for one board — the "Saved Filters" feature.
 * `criteria` is stored as a loosely-typed object (mirrors `Issue.customFields`'s
 * `Mixed` precedent) rather than one column per possible filter, since the
 * set of filterable fields (assignee/priority/status/reporter/labels/type/
 * epic/sprint/due date/overdue) is exactly the board toolbar's own filter
 * bar state — see `interfaces/board.interface.ts#BoardFilterCriteria` for
 * the actual shape callers should send.
 */
export interface IBoardFilter extends Document<Types.ObjectId> {
  boardId: Types.ObjectId;
  userId: Types.ObjectId;
  name: string;
  criteria: Record<string, unknown>;
  /** Visible to every project member with board access, not just its creator. */
  isShared: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const boardFilterSchema = new Schema<IBoardFilter>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    criteria: { type: Schema.Types.Mixed, default: {} },
    isShared: { type: Boolean, default: false },
  },
  { timestamps: true },
);

boardFilterSchema.index({ boardId: 1, userId: 1 });

export const BoardFilterModel = model<IBoardFilter>('BoardFilter', boardFilterSchema);
