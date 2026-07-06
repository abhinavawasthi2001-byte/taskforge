import { Schema, model, type Document, type Types } from 'mongoose';

export interface ISavedSearch extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  name: string;
  queryText: string;
  queryData: Record<string, any>;
  isPublic: boolean;
  type: 'issue' | 'project' | 'global';
  createdAt: Date;
  updatedAt: Date;
}

const savedSearchSchema = new Schema<ISavedSearch>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    queryText: { type: String, default: '', trim: true },
    queryData: { type: Schema.Types.Mixed, default: {} },
    isPublic: { type: Boolean, default: false, index: true },
    type: { type: String, enum: ['issue', 'project', 'global'], default: 'global' },
  },
  { timestamps: true },
);

export const SavedSearchModel = model<ISavedSearch>('SavedSearch', savedSearchSchema);
