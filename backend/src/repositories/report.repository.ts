import { Types, type UpdateQuery } from 'mongoose';

import { ReportModel, type IReport } from '@/models/report.model';

export const reportRepository = {
  create(data: Partial<IReport>): Promise<IReport> {
    return ReportModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IReport | null> {
    return ReportModel.findById(id).exec();
  },

  findList(workspaceId: Types.ObjectId | string, projectId?: string | null): Promise<IReport[]> {
    const filter: Record<string, any> = { workspaceId };
    if (projectId) {
      filter.projectId = new Types.ObjectId(projectId);
    }
    return ReportModel.find(filter).sort({ createdAt: -1 }).exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IReport>): Promise<IReport | null> {
    return ReportModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ReportModel.deleteOne({ _id: id }).exec();
  },
};
