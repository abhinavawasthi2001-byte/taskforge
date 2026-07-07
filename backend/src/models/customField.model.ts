import { Schema, model, type Document, type Types } from 'mongoose';

export interface ICustomField extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null; // Null means workspace-wide field
  name: string;
  description: string | null;
  type:
    | 'short_text'
    | 'long_text'
    | 'number'
    | 'date'
    | 'checkbox'
    | 'single_select'
    | 'multi_select'
    | 'user';
  config: {
    options?: string[]; // Dropdown options for single/multi select
    defaultValue?: any;
    isRequired?: boolean;
    isUnique?: boolean;
    placeholder?: string;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const customFieldSchema = new Schema<ICustomField>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    description: { type: String, default: null, trim: true },
    type: {
      type: String,
      enum: ['short_text', 'long_text', 'number', 'date', 'checkbox', 'single_select', 'multi_select', 'user'],
      required: true,
    },
    config: {
      options: [{ type: String, trim: true }],
      defaultValue: { type: Schema.Types.Mixed, default: null },
      isRequired: { type: Boolean, default: false },
      isUnique: { type: Boolean, default: false },
      placeholder: { type: String, default: '' },
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

// Unique field name per workspace/project
customFieldSchema.index({ workspaceId: 1, projectId: 1, name: 1 }, { unique: true });

export const CustomFieldModel = model<ICustomField>('CustomField', customFieldSchema);
