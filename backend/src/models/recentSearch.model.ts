import { Schema, model, type Document, type Types } from 'mongoose';

export interface IRecentSearch extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  queryText: string;
  createdAt: Date;
  updatedAt: Date;
}

const recentSearchSchema = new Schema<IRecentSearch>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    queryText: { type: String, required: true, trim: true, maxlength: 200 },
  },
  { timestamps: true },
);

export const RecentSearchModel = model<IRecentSearch>('RecentSearch', recentSearchSchema);
