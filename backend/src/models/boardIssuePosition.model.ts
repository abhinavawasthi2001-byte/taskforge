import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Stores per-board ordering of issues within their columns.
 * Using float `order` values allows midpoint insertion without full reindexing:
 * inserting between positions 1000 and 2000 → 1500, then between 1000 and 1500 → 1250, etc.
 * When gap collapses below threshold a full reindex pass resets to multiples of 1000.
 */
export interface IBoardIssuePosition extends Document<Types.ObjectId> {
  boardId: Types.ObjectId;
  columnId: Types.ObjectId;
  issueId: Types.ObjectId;
  /** Float position value — lower = higher in column */
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const boardIssuePositionSchema = new Schema<IBoardIssuePosition>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    columnId: { type: Schema.Types.ObjectId, ref: 'BoardColumn', required: true, index: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    order: { type: Number, required: true, default: 1000 },
  },
  { timestamps: true },
);

// Each issue can only exist once per board — guarantees single position per board
boardIssuePositionSchema.index({ boardId: 1, issueId: 1 }, { unique: true });
// Primary index for fetching + sorting a column's issues
boardIssuePositionSchema.index({ boardId: 1, columnId: 1, order: 1 });

export const BoardIssuePositionModel = model<IBoardIssuePosition>(
  'BoardIssuePosition',
  boardIssuePositionSchema,
);
