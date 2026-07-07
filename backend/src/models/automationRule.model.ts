import { Schema, model, type Document, type Types } from 'mongoose';

export interface IAutomationRule extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  title: string;
  trigger: 'issue_created' | 'status_changed' | 'comment_added';
  conditions: {
    field: string;
    operator: 'equals' | 'not_equals' | 'contains';
    value: string;
  }[];
  actions: {
    type: 'assign_user' | 'change_status' | 'change_priority' | 'send_email';
    value: string;
  }[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const automationRuleSchema = new Schema<IAutomationRule>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    trigger: {
      type: String,
      enum: ['issue_created', 'status_changed', 'comment_added'],
      required: true,
    },
    conditions: [
      {
        field: { type: String, required: true },
        operator: { type: String, enum: ['equals', 'not_equals', 'contains'], required: true },
        value: { type: String, required: true },
      },
    ],
    actions: [
      {
        type: { type: String, enum: ['assign_user', 'change_status', 'change_priority', 'send_email'], required: true },
        value: { type: String, required: true },
      },
    ],
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const AutomationRuleModel = model<IAutomationRule>('AutomationRule', automationRuleSchema);
