import { Types } from 'mongoose';

import { dashboardRepository } from '@/repositories/dashboard.repository';
import type { IDashboard } from '@/models/dashboard.model';

export const dashboardService = {
  async createDashboard(data: {
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    userId: string | Types.ObjectId;
    title: string;
    widgets?: any[];
    visibility?: 'public' | 'private' | 'workspace';
  }): Promise<IDashboard> {
    return dashboardRepository.create({
      workspaceId: new Types.ObjectId(data.workspaceId),
      projectId: data.projectId ? new Types.ObjectId(data.projectId) : null,
      userId: new Types.ObjectId(data.userId),
      title: data.title,
      widgets: data.widgets || [],
      visibility: data.visibility || 'workspace',
      isFavorite: false,
    });
  },

  async getDashboard(id: string): Promise<IDashboard | null> {
    return dashboardRepository.findById(id);
  },

  async listDashboards(workspaceId: string, projectId?: string | null): Promise<IDashboard[]> {
    return dashboardRepository.findList(workspaceId, projectId);
  },

  async updateDashboard(id: string, updates: Partial<IDashboard>): Promise<IDashboard | null> {
    return dashboardRepository.updateById(id, { $set: updates });
  },

  async deleteDashboard(id: string): Promise<void> {
    await dashboardRepository.deleteById(id);
  },

  async duplicateDashboard(id: string, userId: string): Promise<IDashboard> {
    const original = await dashboardRepository.findById(id);
    if (!original) throw new Error('Dashboard not found');

    return dashboardRepository.create({
      workspaceId: original.workspaceId,
      projectId: original.projectId,
      userId: new Types.ObjectId(userId),
      title: `${original.title} (Copy)`,
      widgets: original.widgets.map((w) => ({
        id: new Types.ObjectId().toString(),
        type: w.type,
        title: w.title,
        w: w.w,
        h: w.h,
        x: w.x,
        y: w.y,
        filters: w.filters,
      })),
      visibility: 'private',
    });
  },
};
