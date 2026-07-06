import { Schema, model, type Document, type Types } from 'mongoose';

export const BOARD_ACTIVITY_ACTIONS = [
  'board_created',
  'board_updated',
  'board_archived',
  'board_restored',
  'board_deleted',
  'board_duplicated',
  'column_created',
  'column_updated',
  'column_deleted',
  'column_archived',
  'column_restored',
  'column_reordered',
  'issue_moved',
  'issue_reordered',
  'issue_added_to_board',
  'issue_removed_from_board',
  'wip_limit_changed',
] as const;

export type BoardActivityAction = (typeof BOARD_ACTIVITY_ACTIONS)[number];

export interface IBoardActivity extends Document<Types.ObjectId> {
  boardId: Types.ObjectId;
  actorId: Types.ObjectId | null;
  action: BoardActivityAction;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const boardActivitySchema = new Schema<IBoardActivity>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    action: { type: String, enum: BOARD_ACTIVITY_ACTIONS, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

boardActivitySchema.index({ boardId: 1, createdAt: -1 });

export const BoardActivityModel = model<IBoardActivity>('BoardActivity', boardActivitySchema);
