import { Schema, model, type Document, type Types } from 'mongoose';

import {
  BOARD_TYPES,
  BOARD_VISIBILITIES,
  DEFAULT_BOARD_COLOR,
  type BoardType,
  type BoardVisibility,
} from '@/constants/board.constants';

/**
 * A Kanban/Scrum-placeholder board scoped to one Project. `favoritedByUserIds`/
 * `pinnedByUserIds` are per-user preferences embedded directly as id arrays
 * (mirroring `ProjectMember.isFavorite`/`isPinned`'s per-user semantics,
 * but a Board has no membership rows of its own to hang a boolean off —
 * see docs/phase-6-boards.md's "Board access piggybacks on ProjectMember"
 * decision) rather than a separate `BoardMember` collection. Swimlane
 * grouping and card density/size are deliberately NOT modelled here —
 * they're transient view preferences, kept client-side only, the same
 * way Issues' table/list/compact view mode is (see
 * `frontend/src/components/issue/IssuesListView.tsx`).
 */
export interface IBoard extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  description: string;
  icon: string;
  color: string;
  type: BoardType;
  visibility: BoardVisibility;
  ownerId: Types.ObjectId;
  isArchived: boolean;
  archivedAt: Date | null;
  favoritedByUserIds: Types.ObjectId[];
  pinnedByUserIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const boardSchema = new Schema<IBoard>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    icon: { type: String, default: '' },
    color: { type: String, default: DEFAULT_BOARD_COLOR, trim: true, maxlength: 20 },
    type: { type: String, enum: BOARD_TYPES, default: 'kanban' },
    visibility: { type: String, enum: BOARD_VISIBILITIES, default: 'project' },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    archivedAt: { type: Date, default: null },
    favoritedByUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    pinnedByUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
  },
  { timestamps: true },
);

// Powers the default "Boards" list for a project (non-archived, newest first).
boardSchema.index({ projectId: 1, isArchived: 1, _id: -1 });
// Added in Phase 8 — see project.model.ts's identical comment on why this sits alongside, not instead of, the current regex-based search.
boardSchema.index({ name: 'text' });

export const BoardModel = model<IBoard>('Board', boardSchema);
