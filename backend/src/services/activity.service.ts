import { Types } from 'mongoose';

import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { activityRepository } from '@/repositories/activity.repository';
import { socketService } from '@/socket/socketServer';
import { type IActivity } from '@/models/activity.model';

export const activityService = {
  async logActivity(
    issueId: Types.ObjectId | string,
    workspaceId: Types.ObjectId | string,
    projectId: Types.ObjectId | string,
    actorUserId: Types.ObjectId | string,
    action: string,
    metadata: Record<string, any> = {},
  ): Promise<void> {
    await issueActivityRepository.create({
      issueId: new Types.ObjectId(issueId),
      workspaceId: new Types.ObjectId(workspaceId),
      projectId: new Types.ObjectId(projectId),
      actorUserId: new Types.ObjectId(actorUserId),
      action,
      metadata,
    });
  },

  async logUnifiedActivity(data: {
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    issueId?: string | Types.ObjectId | null;
    userId: string | Types.ObjectId;
    type: string;
    details?: Record<string, any>;
    description: string;
  }): Promise<IActivity> {
    const activity = await activityRepository.create({
      workspaceId: new Types.ObjectId(data.workspaceId),
      projectId: data.projectId ? new Types.ObjectId(data.projectId) : null,
      issueId: data.issueId ? new Types.ObjectId(data.issueId) : null,
      userId: new Types.ObjectId(data.userId),
      type: data.type,
      details: data.details || {},
      description: data.description,
    });

    const populated = await activity.populate('userId', 'firstName lastName avatarUrl');

    // Broadcast real-time activity changes
    if (data.projectId) {
      socketService.broadcastToProject(data.projectId.toString(), 'activity:new', populated);
    } else {
      socketService.broadcastToWorkspace(data.workspaceId.toString(), 'activity:new', populated);
    }

    return populated;
  },
};
