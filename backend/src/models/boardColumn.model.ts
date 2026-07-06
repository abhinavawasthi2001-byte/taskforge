import { Schema, model, type Document, type Types } from 'mongoose';

export interface IBoardColumn extends Document<Types.ObjectId> {
  boardId: Types.ObjectId;
  projectId: Types.ObjectId;
  /** Maps this column to a project-level workflow status */
  statusId: Types.ObjectId;
  name: string;
  color: string;
  icon: string | null;
  order: number;
  /** Max issues allowed in this column (null = unlimited) */
  wipLimit: number | null;
  isDoneColumn: boolean;
  isCollapsed: boolean;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const boardColumnSchema = new Schema<IBoardColumn>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    statusId: { type: Schema.Types.ObjectId, ref: 'ProjectStatus', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    color: { type: String, default: '#94a3b8', trim: true, maxlength: 20 },
    icon: { type: String, default: null, trim: true, maxlength: 10 },
    order: { type: Number, required: true, default: 0 },
    wipLimit: { type: Number, default: null, min: 1 },
    isDoneColumn: { type: Boolean, default: false },
    isCollapsed: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Primary sort for column ordering on a board
boardColumnSchema.index({ boardId: 1, order: 1 });
// Unique: one column per status per board
boardColumnSchema.index({ boardId: 1, statusId: 1 }, { unique: true, sparse: true });

export const BoardColumnModel = model<IBoardColumn>('BoardColumn', boardColumnSchema);
