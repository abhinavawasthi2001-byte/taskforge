import { Schema, model, type Document, type Types } from 'mongoose';

export const BOARD_TYPES = ['kanban', 'scrum', 'personal', 'team'] as const;
export type BoardType = (typeof BOARD_TYPES)[number];

export const BOARD_VISIBILITIES = ['public', 'private'] as const;
export type BoardVisibility = (typeof BOARD_VISIBILITIES)[number];

export interface IBoard extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  name: string;
  description: string;
  boardType: BoardType;
  icon: string | null;
  color: string;
  visibility: BoardVisibility;
  ownerId: Types.ObjectId;
  isArchived: boolean;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const boardSchema = new Schema<IBoard>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    boardType: { type: String, enum: BOARD_TYPES, default: 'kanban', index: true },
    icon: { type: String, default: null, trim: true, maxlength: 10 },
    color: { type: String, default: '#6366f1', trim: true, maxlength: 20 },
    visibility: { type: String, enum: BOARD_VISIBILITIES, default: 'public' },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

boardSchema.index({ projectId: 1, name: 1 });
boardSchema.index({ projectId: 1, isArchived: 1 });

export const BoardModel = model<IBoard>('Board', boardSchema);
