import { Schema, model, type Document, type Types } from 'mongoose';

import { DEFAULT_COLUMN_COLOR } from '@/constants/board.constants';

/**
 * A column maps to one or more of the OWNING project's `ProjectStatus`
 * rows (Phase 4) — moving a card into this column sets `Issue.statusId`
 * to `statusIds[0]` (the "primary" mapped status), exactly how Jira lets
 * several granular statuses collapse into one visual column. There is
 * deliberately no separate "Backlog" column: an issue with no
 * `BoardIssuePosition` row (or one with `columnId: null`) for this board
 * IS the backlog — see `boardIssuePosition.model.ts`. Column-collapsed
 * state is NOT stored here; it's a per-user, per-board UI preference kept
 * in the frontend's `localStorage`, the same convention the Sidebar's
 * collapsed state already uses (`SidebarProvider.tsx`).
 */
export interface IBoardColumn extends Document<Types.ObjectId> {
  boardId: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  color: string;
  icon: string;
  order: number;
  wipLimit: number | null;
  statusIds: Types.ObjectId[];
  isDoneColumn: boolean;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const boardColumnSchema = new Schema<IBoardColumn>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    color: { type: String, default: DEFAULT_COLUMN_COLOR, trim: true, maxlength: 20 },
    icon: { type: String, default: '' },
    order: { type: Number, default: 0 },
    wipLimit: { type: Number, default: null, min: 1 },
    statusIds: { type: [Schema.Types.ObjectId], ref: 'ProjectStatus', default: [] },
    isDoneColumn: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

// Powers the ordered column list a board renders.
boardColumnSchema.index({ boardId: 1, isArchived: 1, order: 1 });

export const BoardColumnModel = model<IBoardColumn>('BoardColumn', boardColumnSchema);
