import { Schema, model, type Document, type Types } from 'mongoose';

import { BOARD_ACTIVITY_ACTIONS, type BoardActivityAction } from '@/constants/board.constants';

/**
 * Human-sentence activity feed for a board — same shape/reasoning as
 * `IssueActivity` (Phase 5): `action` is a known, closed set here (a
 * board's activity vocabulary is small and fixed, unlike Issue's
 * free-form-ish action strings), `metadata` carries whatever the
 * frontend needs to render the sentence (e.g. `{ fromColumnName,
 * toColumnName, issueKey }` for `issue.moved`).
 */
export interface IBoardActivity extends Document<Types.ObjectId> {
  boardId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  action: BoardActivityAction;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const boardActivitySchema = new Schema<IBoardActivity>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: BOARD_ACTIVITY_ACTIONS, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

boardActivitySchema.index({ boardId: 1, _id: -1 });

export const BoardActivityModel = model<IBoardActivity>('BoardActivity', boardActivitySchema);
