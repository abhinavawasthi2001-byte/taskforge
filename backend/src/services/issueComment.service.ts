import { Types } from 'mongoose';

import type { CursorPageDto, IssueCommentDto } from '@/interfaces/issue.interface';
import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { issueCommentRepository } from '@/repositories/issueComment.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { issueNotificationsService } from '@/services/issueNotifications.service';
import { emitToIssue, emitToProject } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toIssueCommentDto } from '@/utils/issueMapper.util';
import type { CreateCommentInput, UpdateCommentInput } from '@/validators/issue.validators';

export const issueCommentService = {
  async create(
    issueId: string,
    authorId: string,
    input: CreateCommentInput,
  ): Promise<IssueCommentDto> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    const comment = await issueCommentRepository.create({
      issueId: issue._id,
      authorId: new Types.ObjectId(authorId),
      parentCommentId: input.parentCommentId ? new Types.ObjectId(input.parentCommentId) : null,
      body: input.body,
      bodyText: input.bodyText ?? '',
      mentionedUserIds: (input.mentionedUserIds ?? []).map((id) => new Types.ObjectId(id)),
      attachmentIds: (input.attachmentIds ?? []).map((id) => new Types.ObjectId(id)),
    });

    await issueRepository.incrementCounters(issueId, { commentCount: 1 });
    // Commenting implicitly starts watching, same as the reporter/assignee auto-watch on create.
    const alreadyWatching = await issueWatcherRepository.find(issueId, authorId);
    if (!alreadyWatching) {
      await issueWatcherRepository.create(issue._id, new Types.ObjectId(authorId));
      await issueRepository.incrementCounters(issueId, { watcherCount: 1 });
    }

    await issueActivityRepository.log({
      issueId: issue._id,
      actorUserId: new Types.ObjectId(authorId),
      action: 'issue.comment_added',
      metadata: { commentId: comment._id.toString() },
    });

    emitToIssue(issueId, 'issue:comment_added', { commentId: comment._id.toString() });
    emitToProject(issue.projectId.toString(), 'issue:comment_added', { issueId });

    // Phase 9: mention ids come from the doc's OWN mention nodes (unioned
    // with the client-provided array for backward compatibility), and
    // delivery goes through the preference-gated dispatcher — replacing
    // Phase 5's email-only `notifyWatchersAndMentions`.
    await issueNotificationsService.onCommentAdded(
      issue,
      comment._id.toString(),
      input.body,
      input.bodyText ?? '',
      input.mentionedUserIds ?? [],
      authorId,
    );

    const withAuthor = await issueCommentRepository.listForIssue(issueId, { limit: 1 });
    const created = withAuthor.items.find((row) => row._id.toString() === comment._id.toString());
    if (!created) {
      throw new ApiError(500, 'Failed to load created comment');
    }
    return toIssueCommentDto(created);
  },

  async list(
    issueId: string,
    options: { cursor?: string; limit?: number },
  ): Promise<CursorPageDto<IssueCommentDto>> {
    const page = await issueCommentRepository.listForIssue(issueId, {
      cursor: options.cursor,
      limit: resolveLimit(options.limit),
    });
    return { items: page.items.map(toIssueCommentDto), nextCursor: page.nextCursor };
  },

  async update(
    commentId: string,
    actorUserId: string,
    input: UpdateCommentInput,
  ): Promise<IssueCommentDto> {
    const comment = await issueCommentRepository.findById(commentId);
    if (!comment || comment.isDeleted) {
      throw new ApiError(404, 'Comment not found');
    }

    const update: Record<string, unknown> = {};
    if (input.body !== undefined) {
      if (comment.authorId.toString() !== actorUserId) {
        throw new ApiError(403, 'You can only edit your own comments');
      }
      update.body = input.body;
      update.bodyText = input.bodyText ?? comment.bodyText;
      update.isEdited = true;
    }
    if (input.isPinned !== undefined) update.isPinned = input.isPinned;
    if (input.isResolved !== undefined) {
      update.isResolved = input.isResolved;
      update.resolvedBy = input.isResolved ? new Types.ObjectId(actorUserId) : null;
      update.resolvedAt = input.isResolved ? new Date() : null;
    }

    await issueCommentRepository.updateById(commentId, update);
    const page = await issueCommentRepository.listForIssue(comment.issueId, { limit: 1 });
    const updated = page.items.find((row) => row._id.toString() === commentId);
    if (!updated) {
      throw new ApiError(500, 'Failed to load updated comment');
    }

    emitToIssue(comment.issueId.toString(), 'issue:comment_updated', { commentId });
    return toIssueCommentDto(updated);
  },

  async remove(commentId: string, actorUserId: string): Promise<void> {
    const comment = await issueCommentRepository.findById(commentId);
    if (!comment || comment.isDeleted) {
      throw new ApiError(404, 'Comment not found');
    }
    if (comment.authorId.toString() !== actorUserId) {
      throw new ApiError(403, 'You can only delete your own comments');
    }

    await issueCommentRepository.updateById(commentId, { isDeleted: true });
    await issueRepository.incrementCounters(comment.issueId, { commentCount: -1 });
    emitToIssue(comment.issueId.toString(), 'issue:comment_deleted', { commentId });
  },

  /** Toggle: reacting again with the same emoji removes it — no separate "unreact" endpoint. */
  async react(commentId: string, actorUserId: string, emoji: string): Promise<IssueCommentDto> {
    const comment = await issueCommentRepository.findById(commentId);
    if (!comment || comment.isDeleted) {
      throw new ApiError(404, 'Comment not found');
    }

    const reactions = comment.reactions.map((reaction) => ({
      emoji: reaction.emoji,
      userIds: [...reaction.userIds],
    }));
    const existing = reactions.find((reaction) => reaction.emoji === emoji);
    const userObjectId = new Types.ObjectId(actorUserId);

    if (existing) {
      const alreadyReacted = existing.userIds.some((id) => id.toString() === actorUserId);
      existing.userIds = alreadyReacted
        ? existing.userIds.filter((id) => id.toString() !== actorUserId)
        : [...existing.userIds, userObjectId];
    } else {
      reactions.push({ emoji, userIds: [userObjectId] });
    }

    await issueCommentRepository.updateById(commentId, {
      reactions: reactions.filter((reaction) => reaction.userIds.length > 0),
    });

    const page = await issueCommentRepository.listForIssue(comment.issueId, { limit: 1 });
    const updated = page.items.find((row) => row._id.toString() === commentId);
    if (!updated) {
      throw new ApiError(500, 'Failed to load updated comment');
    }
    emitToIssue(comment.issueId.toString(), 'issue:comment_updated', { commentId });
    return toIssueCommentDto(updated);
  },
};
