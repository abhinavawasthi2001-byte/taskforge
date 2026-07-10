import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * One row per (board, issue) — where that issue currently sits ON THIS
 * BOARD. `columnId: null` means the issue is in the board's Backlog, not
 * yet placed on the Kanban view; this is a deliberate unification (one
 * model, one rank field, one index) rather than a separate "backlog
 * order" concept. An issue with NO row at all for a given board is ALSO
 * treated as backlog (see `board.service.ts#listBacklog`) — a row is only
 * created the first time an issue is dragged/added anywhere on the board,
 * so creating a brand-new board never requires backfilling one row per
 * existing project issue.
 *
 * `rank` is a fractional-indexing string (`utils/lexorank.util.ts`), not
 * an integer `order` — a column can hold hundreds of cards, and reordering
 * one card must only ever touch its own row.
 */
export interface IBoardIssuePosition extends Document<Types.ObjectId> {
  boardId: Types.ObjectId;
  columnId: Types.ObjectId | null;
  issueId: Types.ObjectId;
  rank: string;
  createdAt: Date;
  updatedAt: Date;
}

const boardIssuePositionSchema = new Schema<IBoardIssuePosition>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    columnId: { type: Schema.Types.ObjectId, ref: 'BoardColumn', default: null, index: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    rank: { type: String, required: true },
  },
  { timestamps: true },
);

// An issue occupies exactly one position per board.
boardIssuePositionSchema.index({ boardId: 1, issueId: 1 }, { unique: true });
// Powers the ordered card fetch for one column (or the backlog, when columnId is null).
boardIssuePositionSchema.index({ boardId: 1, columnId: 1, rank: 1 });

export const BoardIssuePositionModel = model<IBoardIssuePosition>(
  'BoardIssuePosition',
  boardIssuePositionSchema,
);
