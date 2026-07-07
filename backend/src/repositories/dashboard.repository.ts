import { Types, type UpdateQuery } from 'mongoose';

import { DashboardModel, type IDashboard } from '@/models/dashboard.model';

export const dashboardRepository = {
  create(data: Partial<IDashboard>): Promise<IDashboard> {
    return DashboardModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IDashboard | null> {
    return DashboardModel.findById(id).exec();
  },

  findList(workspaceId: Types.ObjectId | string, projectId?: string | null): Promise<IDashboard[]> {
    const filter: Record<string, any> = { workspaceId };
    if (projectId) {
      filter.projectId = new Types.ObjectId(projectId);
    }
    return DashboardModel.find(filter).sort({ isFavorite: -1, title: 1 }).exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IDashboard>): Promise<IDashboard | null> {
    return DashboardModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await DashboardModel.deleteOne({ _id: id }).exec();
  },
};
