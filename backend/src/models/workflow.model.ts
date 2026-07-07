import { Schema, model, type Document, type Types } from 'mongoose';

export interface IWorkflowTransition {
  id: string;
  name: string;
  fromState: string; // Status ID or category
  toState: string; // Target status ID or category
  requiredRoles: string[]; // Role restriction
}

export interface IWorkflow extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  title: string;
  description: string | null;
  states: string[]; // Allowed status IDs/names
  transitions: IWorkflowTransition[];
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const workflowTransitionSchema = new Schema<IWorkflowTransition>({
  id: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  fromState: { type: String, required: true },
  toState: { type: String, required: true },
  requiredRoles: [{ type: String }],
});

const workflowSchema = new Schema<IWorkflow>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: null, trim: true },
    states: [{ type: String, required: true }],
    transitions: [workflowTransitionSchema],
    isPublished: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

export const WorkflowModel = model<IWorkflow>('Workflow', workflowSchema);
