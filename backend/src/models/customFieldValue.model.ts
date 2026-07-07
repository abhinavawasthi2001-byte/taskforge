import { Schema, model, type Document, type Types } from 'mongoose';

export interface ICustomFieldValue extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  fieldId: Types.ObjectId;
  value: any; // Can be string, number, boolean, array, etc.
  createdAt: Date;
  updatedAt: Date;
}

const customFieldValueSchema = new Schema<ICustomFieldValue>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    fieldId: { type: Schema.Types.ObjectId, ref: 'CustomField', required: true, index: true },
    value: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

// Enforce unique field value per issue
customFieldValueSchema.index({ issueId: 1, fieldId: 1 }, { unique: true });

export const CustomFieldValueModel = model<ICustomFieldValue>('CustomFieldValue', customFieldValueSchema);
