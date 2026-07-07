import { Types } from 'mongoose';

import { WorkflowModel, type IWorkflow } from '@/models/workflow.model';

export const workflowRepository = {
  create(data: Partial<IWorkflow>): Promise<IWorkflow> {
    return WorkflowModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IWorkflow | null> {
    return WorkflowModel.findById(id).exec();
  },

  findList(workspaceId: Types.ObjectId | string, projectId?: string | null): Promise<IWorkflow[]> {
    const query: Record<string, any> = { workspaceId };
    if (projectId) {
      query.projectId = new Types.ObjectId(projectId);
    }
    return WorkflowModel.find(query).exec();
  },

  updateById(id: Types.ObjectId | string, updates: Partial<IWorkflow>): Promise<IWorkflow | null> {
    return WorkflowModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).exec();
  },

  async delete(id: Types.ObjectId | string): Promise<void> {
    await WorkflowModel.deleteOne({ _id: id }).exec();
  },
};
