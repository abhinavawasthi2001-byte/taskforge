import { Types } from 'mongoose';

import { reportRepository } from '@/repositories/report.repository';
import { scheduledReportRepository } from '@/repositories/scheduledReport.repository';
import type { IReport } from '@/models/report.model';
import type { IScheduledReport } from '@/models/scheduledReport.model';

export const reportService = {
  async createReport(data: {
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    userId: string | Types.ObjectId;
    title: string;
    type: string;
    filters?: Record<string, any>;
  }): Promise<IReport> {
    return reportRepository.create({
      workspaceId: new Types.ObjectId(data.workspaceId),
      projectId: data.projectId ? new Types.ObjectId(data.projectId) : null,
      userId: new Types.ObjectId(data.userId),
      title: data.title,
      type: data.type,
      filters: data.filters || {},
    });
  },

  async listReports(workspaceId: string, projectId?: string | null): Promise<IReport[]> {
    return reportRepository.findList(workspaceId, projectId);
  },

  async updateReport(id: string, updates: Partial<IReport>): Promise<IReport | null> {
    return reportRepository.updateById(id, { $set: updates });
  },

  async deleteReport(id: string): Promise<void> {
    await reportRepository.deleteById(id);
  },

  async scheduleReport(data: {
    workspaceId: string | Types.ObjectId;
    reportId: string | Types.ObjectId;
    userId: string | Types.ObjectId;
    schedule: 'daily' | 'weekly' | 'monthly';
    recipients: string[];
  }): Promise<IScheduledReport> {
    return scheduledReportRepository.create({
      workspaceId: new Types.ObjectId(data.workspaceId),
      reportId: new Types.ObjectId(data.reportId),
      userId: new Types.ObjectId(data.userId),
      schedule: data.schedule,
      recipients: data.recipients,
      lastRun: null,
    });
  },
};
