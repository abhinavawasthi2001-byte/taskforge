import { Types } from 'mongoose';

import { customFieldRepository } from '@/repositories/customField.repository';
import type { ICustomField } from '@/models/customField.model';

export const customFieldService = {
  async createField(data: {
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    name: string;
    description?: string | null;
    type: ICustomField['type'];
    config?: ICustomField['config'];
  }): Promise<ICustomField> {
    return customFieldRepository.create({
      workspaceId: new Types.ObjectId(data.workspaceId),
      projectId: data.projectId ? new Types.ObjectId(data.projectId) : null,
      name: data.name,
      description: data.description || null,
      type: data.type,
      config: data.config || {},
      isActive: true,
    });
  },

  async listFields(workspaceId: string, projectId?: string | null): Promise<ICustomField[]> {
    return customFieldRepository.findList(workspaceId, projectId);
  },

  async deleteField(id: string): Promise<void> {
    await customFieldRepository.delete(id);
  },

  async setFieldValue(issueId: string, fieldId: string, value: any): Promise<void> {
    await customFieldRepository.setFieldValue(issueId, fieldId, value);
  },

  async getFieldValues(issueId: string): Promise<any[]> {
    const values = await customFieldRepository.getFieldValues(issueId);
    return values.map((val) => ({
      fieldId: (val.fieldId as any)?._id || val.fieldId,
      name: (val.fieldId as any)?.name,
      type: (val.fieldId as any)?.type,
      value: val.value,
    }));
  },
};
