import { Types, type UpdateQuery } from 'mongoose';

import { ScheduledReportModel, type IScheduledReport } from '@/models/scheduledReport.model';

export const scheduledReportRepository = {
  create(data: Partial<IScheduledReport>): Promise<IScheduledReport> {
    return ScheduledReportModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IScheduledReport | null> {
    return ScheduledReportModel.findById(id).exec();
  },

  findList(workspaceId: Types.ObjectId | string): Promise<IScheduledReport[]> {
    return ScheduledReportModel.find({ workspaceId }).populate('reportId').exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IScheduledReport>): Promise<IScheduledReport | null> {
    return ScheduledReportModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ScheduledReportModel.deleteOne({ _id: id }).exec();
  },

  findActiveForScheduler(): Promise<IScheduledReport[]> {
    return ScheduledReportModel.find().populate('reportId').exec();
  },
};
