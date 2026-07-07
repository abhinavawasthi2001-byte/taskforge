import { Types } from 'mongoose';

import { ActivityModel, type IActivity } from '@/models/activity.model';

export const activityRepository = {
  create(data: Partial<IActivity>): Promise<IActivity> {
    return ActivityModel.create(data);
  },

  listForWorkspace(workspaceId: Types.ObjectId | string): Promise<IActivity[]> {
    return ActivityModel.find({ workspaceId })
      .sort({ createdAt: -1 })
      .populate('userId', 'firstName lastName avatarUrl')
      .exec();
  },

  listForProject(projectId: Types.ObjectId | string): Promise<IActivity[]> {
    return ActivityModel.find({ projectId })
      .sort({ createdAt: -1 })
      .populate('userId', 'firstName lastName avatarUrl')
      .exec();
  },

  listForIssue(issueId: Types.ObjectId | string): Promise<IActivity[]> {
    return ActivityModel.find({ issueId })
      .sort({ createdAt: -1 })
      .populate('userId', 'firstName lastName avatarUrl')
      .exec();
  },
};
