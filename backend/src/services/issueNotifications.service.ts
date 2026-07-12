import { Types } from 'mongoose';

import { env } from '@/config/env.config';
import type { IIssue } from '@/models/issue.model';
import type { IIssueHistoryChange } from '@/models/issueHistory.model';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { mentionRepository } from '@/repositories/mention.repository';
import { userRepository } from '@/repositories/user.repository';
import { activityFeedService } from '@/services/activityFeed.service';
import { notificationService } from '@/services/notification.service';
import { extractMentionedUserIds } from '@/utils/mentionExtractor.util';
import { logger } from '@/utils/logger.util';

/**
 * Every Phase 9 notification/activity emission for the Issue domain,
 * concentrated in ONE new file so the touches inside Phase 5's
 * `issue.service.ts`/`issueComment.service.ts` are single calls — the
 * same "new phase adds a service, old services gain a line" shape as
 * Phase 7's cascade-delete touches. Everything here is best-effort
 * (called un-awaited-critically after the mutation is already persisted)
 * and preference-gated by the dispatcher.
 */

function issueUrl(issue: Pick<IIssue, 'workspaceId' | 'projectId'> & { _id: Types.ObjectId }): string {
  return `${env.clientOrigin}/workspaces/${issue.workspaceId.toString()}/projects/${issue.projectId.toString()}/issues/${issue._id.toString()}`;
}

async function watcherIds(issueId: string): Promise<string[]> {
  const rows = await issueWatcherRepository.listUserIdsForIssue(issueId);
  return rows.map((row) => row.userId.toString());
}

async function resolveActorName(actorUserId: string): Promise<string> {
  const actor = await userRepository.findById(actorUserId);
  return actor ? `${actor.firstName} ${actor.lastName}` : 'Someone';
}

async function recordMentions(
  issue: IIssue,
  actorUserId: string,
  mentionedUserIds: string[],
  commentId: string | null,
  snippet: string,
): Promise<void> {
  const targets = mentionedUserIds.filter((id) => id !== actorUserId);
  if (targets.length === 0) return;

  await mentionRepository.createMany(
    targets.map((mentionedUserId) => ({
      mentionedUserId: new Types.ObjectId(mentionedUserId),
      actorUserId: new Types.ObjectId(actorUserId),
      workspaceId: issue.workspaceId,
      projectId: issue.projectId,
      issueId: issue._id,
      commentId: commentId ? new Types.ObjectId(commentId) : null,
      snippet: snippet.slice(0, 500),
    })),
  );
}

export const issueNotificationsService = {
  /** Fired after issue create is fully persisted — assignment notification, description mentions, unified activity row. */
  async onIssueCreated(issue: IIssue, actorUserId: string): Promise<void> {
    try {
      const actorName = await resolveActorName(actorUserId);
      await activityFeedService.log({
        workspaceId: issue.workspaceId,
        projectId: issue.projectId,
        issueId: issue._id,
        actorUserId: new Types.ObjectId(actorUserId),
        action: 'issue.created',
        metadata: { key: issue.key, title: issue.title },
      });

      if (issue.assigneeId && issue.assigneeId.toString() !== actorUserId) {
        await notificationService.dispatch({
          recipientIds: [issue.assigneeId.toString()],
          actorUserId,
          type: 'issue_assigned',
          title: `${actorName} assigned you ${issue.key}`,
          body: issue.title,
          workspaceId: issue.workspaceId.toString(),
          projectId: issue.projectId.toString(),
          issueId: issue._id.toString(),
          entityType: 'issue',
          entityId: issue._id.toString(),
          emailUrl: issueUrl(issue),
        });
      }

      const mentioned = extractMentionedUserIds(issue.description);
      if (mentioned.length > 0) {
        await recordMentions(issue, actorUserId, mentioned, null, issue.title);
        await notificationService.dispatch({
          recipientIds: mentioned,
          actorUserId,
          type: 'issue_mention',
          title: `${actorName} mentioned you on ${issue.key}`,
          body: issue.title,
          workspaceId: issue.workspaceId.toString(),
          projectId: issue.projectId.toString(),
          issueId: issue._id.toString(),
          entityType: 'issue',
          entityId: issue._id.toString(),
          emailUrl: issueUrl(issue),
        });
      }
    } catch (error) {
      logger.error('Issue-created notifications failed', error);
    }
  },

  /**
   * Fired after issue update is fully persisted. `changes` is the SAME
   * array the IssueHistory write already computed — its frozen
   * `oldValueDisplay`/`newValueDisplay` strings become notification copy
   * with zero extra lookups. Watchers get the most specific type the
   * change set supports (status > priority > generic update); the newly
   * assigned user always gets `issue_assigned`.
   */
  async onIssueUpdated(
    issue: IIssue,
    previousDescription: Record<string, unknown> | null,
    changes: IIssueHistoryChange[],
    actorUserId: string,
  ): Promise<void> {
    try {
      if (changes.length === 0) return;
      const actorName = await resolveActorName(actorUserId);

      const changedFields = changes.map((change) => change.field);
      const statusChange = changes.find((change) => change.field === 'statusId');
      const priorityChange = changes.find((change) => change.field === 'priorityId');
      const assigneeChange = changes.find((change) => change.field === 'assigneeId');

      await activityFeedService.log({
        workspaceId: issue.workspaceId,
        projectId: issue.projectId,
        issueId: issue._id,
        actorUserId: new Types.ObjectId(actorUserId),
        action: statusChange
          ? 'issue.status_changed'
          : priorityChange
            ? 'issue.priority_changed'
            : 'issue.updated',
        metadata: {
          key: issue.key,
          title: issue.title,
          fields: changedFields,
          ...(statusChange && {
            from: statusChange.oldValueDisplay,
            to: statusChange.newValueDisplay,
          }),
          ...(!statusChange &&
            priorityChange && {
              from: priorityChange.oldValueDisplay,
              to: priorityChange.newValueDisplay,
            }),
        },
      });

      if (assigneeChange && issue.assigneeId && issue.assigneeId.toString() !== actorUserId) {
        await notificationService.dispatch({
          recipientIds: [issue.assigneeId.toString()],
          actorUserId,
          type: 'issue_assigned',
          title: `${actorName} assigned you ${issue.key}`,
          body: issue.title,
          workspaceId: issue.workspaceId.toString(),
          projectId: issue.projectId.toString(),
          issueId: issue._id.toString(),
          entityType: 'issue',
          entityId: issue._id.toString(),
          emailUrl: issueUrl(issue),
        });
      }

      // Watchers: one notification per update, at the most specific type.
      // This is ALSO what closes Phase 5's documented gap where
      // sendWatcherNotificationEmail claimed to fire on status changes but
      // never did — the dispatcher's email channel now covers it.
      const watchers = await watcherIds(issue._id.toString());
      if (watchers.length > 0) {
        const specific = statusChange ?? priorityChange;
        await notificationService.dispatch({
          recipientIds: watchers,
          actorUserId,
          type: statusChange
            ? 'issue_status_changed'
            : priorityChange
              ? 'issue_priority_changed'
              : 'issue_updated',
          title: specific
            ? `${issue.key}: ${statusChange ? 'status' : 'priority'} changed to ${specific.newValueDisplay ?? '—'}`
            : `${actorName} updated ${issue.key}`,
          body: specific
            ? `${actorName} changed ${statusChange ? 'status' : 'priority'} from ${specific.oldValueDisplay ?? '—'} to ${specific.newValueDisplay ?? '—'} on “${issue.title}”`
            : `Changed: ${changedFields.join(', ')}`,
          workspaceId: issue.workspaceId.toString(),
          projectId: issue.projectId.toString(),
          issueId: issue._id.toString(),
          entityType: 'issue',
          entityId: issue._id.toString(),
          emailUrl: issueUrl(issue),
        });
      }

      // Only NEWLY added description mentions notify — re-saving a
      // description must not re-ping everyone already mentioned in it.
      if (changedFields.includes('description')) {
        const before = new Set(extractMentionedUserIds(previousDescription));
        const added = extractMentionedUserIds(issue.description).filter((id) => !before.has(id));
        if (added.length > 0) {
          await recordMentions(issue, actorUserId, added, null, issue.title);
          await notificationService.dispatch({
            recipientIds: added,
            actorUserId,
            type: 'issue_mention',
            title: `${actorName} mentioned you on ${issue.key}`,
            body: issue.title,
            workspaceId: issue.workspaceId.toString(),
            projectId: issue.projectId.toString(),
            issueId: issue._id.toString(),
            entityType: 'issue',
            entityId: issue._id.toString(),
            emailUrl: issueUrl(issue),
          });
        }
      }
    } catch (error) {
      logger.error('Issue-updated notifications failed', error);
    }
  },

  /** Fired after a comment is persisted — comment mentions (doc-extracted ∪ client-provided), watcher fan-out, unified activity row. */
  async onCommentAdded(
    issue: IIssue,
    commentId: string,
    commentBody: unknown,
    commentText: string,
    clientMentionedUserIds: string[],
    actorUserId: string,
  ): Promise<void> {
    try {
      const actorName = await resolveActorName(actorUserId);
      await activityFeedService.log({
        workspaceId: issue.workspaceId,
        projectId: issue.projectId,
        issueId: issue._id,
        actorUserId: new Types.ObjectId(actorUserId),
        action: 'comment.added',
        metadata: { key: issue.key, title: issue.title },
      });

      const mentioned = [
        ...new Set([
          ...extractMentionedUserIds(commentBody),
          ...clientMentionedUserIds.filter((id) => Types.ObjectId.isValid(id)),
        ]),
      ];

      if (mentioned.length > 0) {
        await recordMentions(issue, actorUserId, mentioned, commentId, commentText || issue.title);
        await notificationService.dispatch({
          recipientIds: mentioned,
          actorUserId,
          type: 'comment_mention',
          title: `${actorName} mentioned you on ${issue.key}`,
          body: commentText.slice(0, 300) || issue.title,
          workspaceId: issue.workspaceId.toString(),
          projectId: issue.projectId.toString(),
          issueId: issue._id.toString(),
          entityType: 'comment',
          entityId: commentId,
          emailUrl: issueUrl(issue),
        });
      }

      // Watchers who were mentioned already got the (stronger) mention
      // notification — don't double-notify them for the same comment.
      const watchers = (await watcherIds(issue._id.toString())).filter(
        (id) => !mentioned.includes(id),
      );
      if (watchers.length > 0) {
        await notificationService.dispatch({
          recipientIds: watchers,
          actorUserId,
          type: 'issue_commented',
          title: `${actorName} commented on ${issue.key}`,
          body: commentText.slice(0, 300) || issue.title,
          workspaceId: issue.workspaceId.toString(),
          projectId: issue.projectId.toString(),
          issueId: issue._id.toString(),
          entityType: 'comment',
          entityId: commentId,
          emailUrl: issueUrl(issue),
        });
      }
    } catch (error) {
      logger.error('Comment notifications failed', error);
    }
  },

  /** Fired after an attachment upload — unified activity row only (uploads are feed-worthy but not notification-worthy noise). */
  async onAttachmentUploaded(issue: IIssue, actorUserId: string, fileName: string): Promise<void> {
    await activityFeedService.log({
      workspaceId: issue.workspaceId,
      projectId: issue.projectId,
      issueId: issue._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'attachment.uploaded',
      metadata: { key: issue.key, title: issue.title, fileName },
    });
  },
};
