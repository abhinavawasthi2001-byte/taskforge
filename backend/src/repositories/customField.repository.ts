import { Types } from 'mongoose';

import { CustomFieldModel, type ICustomField } from '@/models/customField.model';
import { CustomFieldValueModel, type ICustomFieldValue } from '@/models/customFieldValue.model';

export const customFieldRepository = {
  create(data: Partial<ICustomField>): Promise<ICustomField> {
    return CustomFieldModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<ICustomField | null> {
    return CustomFieldModel.findById(id).exec();
  },

  findList(workspaceId: Types.ObjectId | string, projectId?: string | null): Promise<ICustomField[]> {
    const query: Record<string, any> = { workspaceId, isActive: true };
    if (projectId) {
      query.projectId = new Types.ObjectId(projectId);
    }
    return CustomFieldModel.find(query).sort({ name: 1 }).exec();
  },

  async delete(id: Types.ObjectId | string): Promise<void> {
    await CustomFieldModel.findByIdAndUpdate(id, { isActive: false });
  },

  // Value storage helpers
  async setFieldValue(issueId: string, fieldId: string, value: any): Promise<ICustomFieldValue> {
    return CustomFieldValueModel.findOneAndUpdate(
      { issueId: new Types.ObjectId(issueId), fieldId: new Types.ObjectId(fieldId) },
      { $set: { value } },
      { upsert: true, new: true },
    ).exec() as Promise<ICustomFieldValue>;
  },

  async getFieldValues(issueId: string): Promise<ICustomFieldValue[]> {
    return CustomFieldValueModel.find({ issueId: new Types.ObjectId(issueId) })
      .populate('fieldId')
      .exec();
  },
};
