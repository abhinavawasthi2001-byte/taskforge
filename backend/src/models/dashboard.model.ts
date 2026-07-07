import { Schema, model, type Document, type Types } from 'mongoose';

export interface IDashboardWidget {
  id: string;
  type: string; // e.g. 'total_issues', 'sprint_burndown', 'velocity'
  title: string;
  w: number; // width in grid columns
  h: number; // height in grid rows
  x: number; // grid x coordinate
  y: number; // grid y coordinate
  filters: Record<string, any>;
}

export interface IDashboard extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  userId: Types.ObjectId; // Owner
  title: string;
  widgets: IDashboardWidget[];
  isFavorite: boolean;
  visibility: 'public' | 'private' | 'workspace';
  createdAt: Date;
  updatedAt: Date;
}

const dashboardWidgetSchema = new Schema<IDashboardWidget>({
  id: { type: String, required: true },
  type: { type: String, required: true },
  title: { type: String, required: true, trim: true },
  w: { type: Number, default: 4 },
  h: { type: Number, default: 3 },
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
  filters: { type: Schema.Types.Mixed, default: {} },
});

const dashboardSchema = new Schema<IDashboard>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    widgets: [dashboardWidgetSchema],
    isFavorite: { type: Boolean, default: false, index: true },
    visibility: {
      type: String,
      enum: ['public', 'private', 'workspace'],
      default: 'workspace',
      index: true,
    },
  },
  { timestamps: true },
);

export const DashboardModel = model<IDashboard>('Dashboard', dashboardSchema);
