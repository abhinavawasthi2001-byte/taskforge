import { Types } from 'mongoose';

import { issueTimeLogRepository } from '@/repositories/issueTimeLog.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { activityService } from '@/services/activity.service';
import { ApiError } from '@/utils/ApiError.util';
import type { IIssueTimeLog } from '@/models/issueTimeLog.model';

export const timeTrackingService = {
  async startTimer(issueId: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<void> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    if (issue.activeTimerStartedAt && issue.activeTimerUserId?.toString() === userId.toString()) {
      throw new ApiError(400, 'Timer is already running for this issue and user');
    }

    // Save timer start state on the issue
    await issueRepository.updateById(issueId, {
      activeTimerStartedAt: new Date(),
      activeTimerUserId: new Types.ObjectId(userId),
    });

    await activityService.logActivity(issueId, issue.workspaceId, issue.projectId, userId, 'timer.started');
  },

  async pauseOrStopTimer(
    issueId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
    description = 'Timer tracking',
    isStop = true,
  ): Promise<IIssueTimeLog | null> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    if (!issue.activeTimerStartedAt || issue.activeTimerUserId?.toString() !== userId.toString()) {
      throw new ApiError(400, 'No active timer running for this issue and user');
    }

    const elapsedMs = Date.now() - issue.activeTimerStartedAt.getTime();
    const elapsedSeconds = Math.round(elapsedMs / 1000);

    // Reset timer on issue
    await issueRepository.updateById(issueId, {
      activeTimerStartedAt: null,
      activeTimerUserId: null,
    });

    let timeLog: IIssueTimeLog | null = null;

    if (elapsedSeconds > 0) {
      // 1. Create a TimeLog record
      timeLog = await issueTimeLogRepository.create({
        issueId: new Types.ObjectId(issueId),
        userId: new Types.ObjectId(userId),
        timeSpentSeconds: elapsedSeconds,
        description,
        loggedAt: new Date(),
      });

      // 2. Adjust remaining estimate (if set)
      if (issue.remainingEstimate !== null) {
        const elapsedMinutes = Math.round(elapsedSeconds / 60);
        const newRemaining = Math.max(0, issue.remainingEstimate - elapsedMinutes);
        await issueRepository.updateById(issueId, { remainingEstimate: newRemaining });
      }
    }

    // 3. Log activity
    await activityService.logActivity(
      issueId,
      issue.workspaceId,
      issue.projectId,
      userId,
      isStop ? 'timer.stopped' : 'timer.paused',
      {
        timeSpentSeconds: elapsedSeconds,
        description,
      },
    );

    return timeLog;
  },

  async logTimeManual(
    issueId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
    timeSpentSeconds: number,
    description: string | null = null,
    loggedAt = new Date(),
  ): Promise<IIssueTimeLog> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    if (timeSpentSeconds <= 0) {
      throw new ApiError(422, 'Logged time must be positive');
    }

    const timeLog = await issueTimeLogRepository.create({
      issueId: new Types.ObjectId(issueId),
      userId: new Types.ObjectId(userId),
      timeSpentSeconds,
      description,
      loggedAt,
    });

    // Adjust remaining estimate
    if (issue.remainingEstimate !== null) {
      const loggedMinutes = Math.round(timeSpentSeconds / 60);
      const newRemaining = Math.max(0, issue.remainingEstimate - loggedMinutes);
      await issueRepository.updateById(issueId, { remainingEstimate: newRemaining });
    }

    await activityService.logActivity(
      issueId,
      issue.workspaceId,
      issue.projectId,
      userId,
      'time.logged',
      {
        timeSpentSeconds,
        description,
      },
    );

    return timeLog;
  },
};
