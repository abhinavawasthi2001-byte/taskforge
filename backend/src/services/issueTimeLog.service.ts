import { Types } from 'mongoose';

import type { CursorPageDto, IssueTimeLogDto } from '@/interfaces/issue.interface';
import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { issueTimeLogRepository } from '@/repositories/issueTimeLog.repository';
import { emitToIssue } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toIssueTimeLogDto } from '@/utils/issueMapper.util';
import type { CreateManualTimeLogInput } from '@/validators/issue.validators';

async function afterLoggingTime(issueId: string, minutes: number): Promise<void> {
  const issue = await issueRepository.findById(issueId);
  if (!issue || issue.remainingEstimateMinutes === null) return;
  // Auto-decrement remaining estimate as time is logged — floored at 0, never goes negative.
  const remaining = Math.max(0, issue.remainingEstimateMinutes - minutes);
  await issueRepository.updateById(issueId, { remainingEstimateMinutes: remaining });
}

export const issueTimeLogService = {
  async list(
    issueId: string,
    options: { cursor?: string; limit?: number },
  ): Promise<CursorPageDto<IssueTimeLogDto>> {
    const page = await issueTimeLogRepository.listForIssue(issueId, {
      cursor: options.cursor,
      limit: resolveLimit(options.limit),
    });
    return { items: page.items.map(toIssueTimeLogDto), nextCursor: page.nextCursor };
  },

  async logManual(
    issueId: string,
    userId: string,
    input: CreateManualTimeLogInput,
  ): Promise<IssueTimeLogDto> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    const log = await issueTimeLogRepository.create({
      issueId: issue._id,
      userId: new Types.ObjectId(userId),
      type: 'manual',
      minutes: input.minutes,
      description: input.description ?? '',
      loggedAt: input.loggedAt ? new Date(input.loggedAt) : new Date(),
    });

    await afterLoggingTime(issueId, input.minutes);
    await issueActivityRepository.log({
      issueId: issue._id,
      actorUserId: new Types.ObjectId(userId),
      action: 'issue.time_logged',
      metadata: { minutes: input.minutes },
    });
    emitToIssue(issueId, 'issue:time_logged', { issueId, minutes: input.minutes });

    const page = await issueTimeLogRepository.listForIssue(issueId, { limit: 1 });
    const created = page.items.find((row) => row._id.toString() === log._id.toString());
    if (!created) throw new ApiError(500, 'Failed to load created time log');
    return toIssueTimeLogDto(created);
  },

  async startTimer(issueId: string, userId: string): Promise<IssueTimeLogDto> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }
    const running = await issueTimeLogRepository.findRunningTimer(issueId, userId);
    if (running) {
      throw new ApiError(409, 'You already have a running timer on this issue');
    }

    const log = await issueTimeLogRepository.create({
      issueId: issue._id,
      userId: new Types.ObjectId(userId),
      type: 'timer',
      startedAt: new Date(),
      stoppedAt: null,
      minutes: null,
    });
    emitToIssue(issueId, 'issue:timer_started', { issueId, userId });

    const page = await issueTimeLogRepository.listForIssue(issueId, { limit: 1 });
    const created = page.items.find((row) => row._id.toString() === log._id.toString());
    if (!created) throw new ApiError(500, 'Failed to load created timer');
    return toIssueTimeLogDto(created);
  },

  /**
   * Backs BOTH "Pause Timer" and "Stop Timer" from the spec — in this
   * model, pausing just ends the current segment (see `IssueTimeLog`'s
   * doc comment); starting again begins a brand-new segment rather than
   * resuming one. One implementation, two controller entry points.
   */
  async stopTimer(issueId: string, userId: string): Promise<IssueTimeLogDto> {
    const running = await issueTimeLogRepository.findRunningTimer(issueId, userId);
    if (!running) {
      throw new ApiError(404, 'No running timer for this issue');
    }

    const stoppedAt = new Date();
    const minutes = Math.max(
      1,
      Math.round((stoppedAt.getTime() - running.startedAt!.getTime()) / 60_000),
    );
    await issueTimeLogRepository.updateById(running._id, { stoppedAt, minutes });

    await afterLoggingTime(issueId, minutes);
    await issueActivityRepository.log({
      issueId: running.issueId,
      actorUserId: new Types.ObjectId(userId),
      action: 'issue.time_logged',
      metadata: { minutes },
    });
    emitToIssue(issueId, 'issue:timer_stopped', { issueId, userId, minutes });

    const page = await issueTimeLogRepository.listForIssue(issueId, { limit: 1 });
    const updated = page.items.find((row) => row._id.toString() === running._id.toString());
    if (!updated) throw new ApiError(500, 'Failed to load stopped timer');
    return toIssueTimeLogDto(updated);
  },

  async getRunningTimer(issueId: string, userId: string): Promise<IssueTimeLogDto | null> {
    const running = await issueTimeLogRepository.findRunningTimer(issueId, userId);
    if (!running) return null;
    const page = await issueTimeLogRepository.listForIssue(issueId, { limit: 50 });
    const withUser = page.items.find((row) => row._id.toString() === running._id.toString());
    return withUser ? toIssueTimeLogDto(withUser) : null;
  },
};
