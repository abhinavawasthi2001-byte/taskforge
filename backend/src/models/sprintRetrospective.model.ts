import { Schema, model, type Document, type Types } from 'mongoose';

export const RETRO_CATEGORIES = ['went_well', 'needs_improvement', 'action_items'] as const;
export type RetroCategory = (typeof RETRO_CATEGORIES)[number];

export interface IRetroComment {
  userId: Types.ObjectId;
  username: string;
  avatarUrl: string | null;
  content: string;
  createdAt: Date;
}

export interface ISprintRetrospective extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  category: RetroCategory;
  content: string;
  votes: Types.ObjectId[];
  isAnonymous: boolean;
  comments: IRetroComment[];
  createdAt: Date;
  updatedAt: Date;
}

const retroCommentSchema = new Schema<IRetroComment>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
  avatarUrl: { type: String, default: null },
  content: { type: String, required: true, trim: true, maxlength: 300 },
  createdAt: { type: Date, default: Date.now },
});

const sprintRetrospectiveSchema = new Schema<ISprintRetrospective>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, enum: RETRO_CATEGORIES, required: true, index: true },
    content: { type: String, required: true, trim: true, maxlength: 500 },
    votes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    isAnonymous: { type: Boolean, default: false },
    comments: [retroCommentSchema],
  },
  { timestamps: true },
);

export const SprintRetrospectiveModel = model<ISprintRetrospective>(
  'SprintRetrospective',
  sprintRetrospectiveSchema,
);
