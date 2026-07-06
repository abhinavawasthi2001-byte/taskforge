import { Types } from 'mongoose';

import { issueActivityRepository } from '@/repositories/issueActivity.repository';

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
};
