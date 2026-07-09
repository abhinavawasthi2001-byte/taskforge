import { Types } from 'mongoose';

import type { IssueWatcherDto } from '@/interfaces/issue.interface';
import { issueRepository } from '@/repositories/issue.repository';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { emitToIssue } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { toIssueWatcherDto } from '@/utils/issueMapper.util';

/**
 * Backs both "Watchers" (Add/Remove/Notify) and "Followers" (Follow/
 * Unfollow) from the spec — see `IssueWatcher`'s doc comment for why
 * they're the same feature. `add`/`remove` default `userId` to the
 * caller (self-watch/unwatch = Follow/Unfollow); an explicit `userId` in
 * the body lets someone with `issue:manage_watchers` add/remove SOMEONE
 * ELSE, which is what the spec's "Add Watcher"/"Remove Watcher" wording
 * (as opposed to "Follow"/"Unfollow") implies.
 */
export const issueWatcherService = {
  async list(issueId: string): Promise<IssueWatcherDto[]> {
    const rows = await issueWatcherRepository.listForIssue(issueId);
    return rows.map(toIssueWatcherDto);
  },

  async add(issueId: string, targetUserId: string): Promise<{ isWatching: boolean }> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    const existing = await issueWatcherRepository.find(issueId, targetUserId);
    if (existing) {
      return { isWatching: true };
    }

    await issueWatcherRepository.create(issue._id, new Types.ObjectId(targetUserId));
    await issueRepository.incrementCounters(issueId, { watcherCount: 1 });
    emitToIssue(issueId, 'issue:watcher_added', { issueId, userId: targetUserId });
    return { isWatching: true };
  },

  async remove(issueId: string, targetUserId: string): Promise<{ isWatching: boolean }> {
    const existing = await issueWatcherRepository.find(issueId, targetUserId);
    if (!existing) {
      return { isWatching: false };
    }

    await issueWatcherRepository.remove(issueId, targetUserId);
    await issueRepository.incrementCounters(issueId, { watcherCount: -1 });
    emitToIssue(issueId, 'issue:watcher_removed', { issueId, userId: targetUserId });
    return { isWatching: false };
  },
};
