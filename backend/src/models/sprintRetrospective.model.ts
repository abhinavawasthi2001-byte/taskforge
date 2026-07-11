import { Schema, model, type Document, type Types } from 'mongoose';

import {
  RETROSPECTIVE_ITEM_CATEGORIES,
  type RetrospectiveItemCategory,
} from '@/constants/sprint.constants';

/**
 * One retrospective per sprint (1:1) — items are embedded (like
 * `IssueChecklist`'s items) rather than their own collection, since
 * they're always fetched/rendered together with their parent and never
 * independently paginated. `isAnonymous` hides `authorId` in the DTO the
 * frontend receives (see `sprintMapper.util.ts`) — the field itself is
 * always stored (an admin/manager may still need it for moderation),
 * only its DISPLAY is suppressed. `voterIds` doubles as both the vote
 * count and "did I already vote" check with no separate tally field.
 */
export interface IRetrospectiveItem {
  _id: Types.ObjectId;
  category: RetrospectiveItemCategory;
  text: string;
  authorId: Types.ObjectId | null;
  /** Only meaningful for `category: 'action_item'`. */
  isActionDone: boolean;
  voterIds: Types.ObjectId[];
  createdAt: Date;
}

export interface ISprintRetrospective extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  projectId: Types.ObjectId;
  isAnonymous: boolean;
  items: IRetrospectiveItem[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const retrospectiveItemSchema = new Schema<IRetrospectiveItem>(
  {
    category: { type: String, enum: RETROSPECTIVE_ITEM_CATEGORIES, required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    isActionDone: { type: Boolean, default: false },
    voterIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
  },
  { _id: true, timestamps: { createdAt: true, updatedAt: false } },
);

const sprintRetrospectiveSchema = new Schema<ISprintRetrospective>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, unique: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    isAnonymous: { type: Boolean, default: false },
    items: { type: [retrospectiveItemSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const SprintRetrospectiveModel = model<ISprintRetrospective>(
  'SprintRetrospective',
  sprintRetrospectiveSchema,
);
