import type { IIssue } from '@/models/issue.model';
import type { IIssueComment } from '@/models/issueComment.model';
import type { IIssueAttachment } from '@/models/issueAttachment.model';
import type { IIssueWatcher } from '@/models/issueWatcher.model';
import type { IIssueRelation } from '@/models/issueRelation.model';
import type { IIssueChecklist } from '@/models/issueChecklist.model';
import type { IIssueTimeLog } from '@/models/issueTimeLog.model';
import type { IIssueActivity } from '@/models/issueActivity.model';
import type { IIssueHistory } from '@/models/issueHistory.model';
import type {
  IssueDto,
  IssueCommentDto,
  IssueAttachmentDto,
  IssueWatcherDto,
  IssueRelationDto,
  IssueChecklistDto,
  IssueTimeLogDto,
  IssueActivityDto,
  IssueHistoryDto,
} from '@/interfaces/issue.interface';

export function toIssueDto(issue: IIssue): IssueDto {
  return {
    id: issue._id.toString(),
    workspaceId: issue.workspaceId.toString(),
    projectId: issue.projectId.toString(),
    key: issue.key,
    number: issue.number,
    title: issue.title,
    description: issue.description,
    issueType: issue.issueType,
    priorityId: issue.priorityId.toString(),
    statusId: issue.statusId.toString(),
    assigneeId: issue.assigneeId ? issue.assigneeId.toString() : null,
    reporterId: issue.reporterId.toString(),
    sprintId: issue.sprintId ? issue.sprintId.toString() : null,
    epicId: issue.epicId ? issue.epicId.toString() : null,
    parentId: issue.parentId ? issue.parentId.toString() : null,
    storyPoints: issue.storyPoints,
    originalEstimate: issue.originalEstimate,
    remainingEstimate: issue.remainingEstimate,
    startDate: issue.startDate ? issue.startDate.toISOString() : null,
    dueDate: issue.dueDate ? issue.dueDate.toISOString() : null,
    completedAt: issue.completedAt ? issue.completedAt.toISOString() : null,
    labels: (issue.labels || []).map((l) => l.toString()),
    environment: issue.environment,
    version: issue.version,
    fixVersion: issue.fixVersion,
    severity: issue.severity,
    reproducibility: issue.reproducibility,
    customFields: issue.customFields instanceof Map ? Object.fromEntries(issue.customFields) : issue.customFields || {},
    isArchived: issue.isArchived,
    activeTimerStartedAt: issue.activeTimerStartedAt ? issue.activeTimerStartedAt.toISOString() : null,
    activeTimerUserId: issue.activeTimerUserId ? issue.activeTimerUserId.toString() : null,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
  };
}

export function toIssueCommentDto(comment: IIssueComment): IssueCommentDto {
  const author = comment.authorId as any;
  return {
    id: comment._id.toString(),
    issueId: comment.issueId.toString(),
    author: {
      id: author?._id?.toString() || comment.authorId?.toString() || '',
      firstName: author?.firstName || '',
      lastName: author?.lastName || '',
      username: author?.username || '',
      email: author?.email || '',
      avatarUrl: author?.avatarUrl || null,
    },
    content: comment.content,
    parentId: comment.parentId ? comment.parentId.toString() : null,
    isPinned: comment.isPinned,
    isResolved: comment.isResolved,
    attachments: (comment.attachments || []).map((a) => a.toString()),
    mentions: (comment.mentions || []).map((m) => m.toString()),
    emojiReactions: comment.emojiReactions instanceof Map ? Object.fromEntries(comment.emojiReactions) : comment.emojiReactions || {},
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  };
}

export function toIssueAttachmentDto(attachment: IIssueAttachment): IssueAttachmentDto {
  const uploader = attachment.uploaderId as any;
  return {
    id: attachment._id.toString(),
    issueId: attachment.issueId.toString(),
    commentId: attachment.commentId ? attachment.commentId.toString() : null,
    uploader: uploader
      ? {
          id: uploader._id?.toString() || attachment.uploaderId.toString(),
          firstName: uploader.firstName || '',
          lastName: uploader.lastName || '',
          username: uploader.username || '',
          avatarUrl: uploader.avatarUrl || null,
        }
      : null,
    filename: attachment.filename,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    fileUrl: attachment.fileUrl,
    version: attachment.version,
    originalAttachmentId: attachment.originalAttachmentId ? attachment.originalAttachmentId.toString() : null,
    createdAt: attachment.createdAt.toISOString(),
  };
}

export function toIssueWatcherDto(watcher: IIssueWatcher): IssueWatcherDto {
  const u = watcher.userId as any;
  return {
    id: watcher._id.toString(),
    issueId: watcher.issueId.toString(),
    user: {
      id: u?._id?.toString() || watcher.userId.toString(),
      firstName: u?.firstName || '',
      lastName: u?.lastName || '',
      username: u?.username || '',
      email: u?.email || '',
      avatarUrl: u?.avatarUrl || null,
    },
    createdAt: watcher.createdAt.toISOString(),
  };
}

export function toIssueRelationDto(relation: IIssueRelation): IssueRelationDto {
  return {
    id: relation._id.toString(),
    issueId: relation.issueId.toString(),
    relatedIssueId: relation.relatedIssueId.toString(),
    type: relation.type,
    createdAt: relation.createdAt.toISOString(),
  };
}

export function toIssueChecklistDto(item: IIssueChecklist): IssueChecklistDto {
  return {
    id: item._id.toString(),
    issueId: item.issueId.toString(),
    title: item.title,
    isCompleted: item.isCompleted,
    order: item.order,
    parentId: item.parentId ? item.parentId.toString() : null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export function toIssueTimeLogDto(log: IIssueTimeLog): IssueTimeLogDto {
  const u = log.userId as any;
  return {
    id: log._id.toString(),
    issueId: log.issueId.toString(),
    user: u
      ? {
          id: u._id?.toString() || log.userId.toString(),
          firstName: u.firstName || '',
          lastName: u.lastName || '',
          username: u.username || '',
          avatarUrl: u.avatarUrl || null,
        }
      : null,
    timeSpentSeconds: log.timeSpentSeconds,
    description: log.description,
    loggedAt: log.loggedAt.toISOString(),
    createdAt: log.createdAt.toISOString(),
  };
}

export function toIssueActivityDto(act: IIssueActivity): IssueActivityDto {
  const actor = act.actorUserId as any;
  return {
    id: act._id.toString(),
    issueId: act.issueId.toString(),
    actor: actor
      ? {
          id: actor._id?.toString() || act.actorUserId.toString(),
          firstName: actor.firstName || '',
          lastName: actor.lastName || '',
          username: actor.username || '',
          avatarUrl: actor.avatarUrl || null,
        }
      : null,
    action: act.action,
    metadata: act.metadata || {},
    createdAt: act.createdAt.toISOString(),
  };
}

export function toIssueHistoryDto(hist: IIssueHistory): IssueHistoryDto {
  const actor = hist.actorUserId as any;
  return {
    id: hist._id.toString(),
    issueId: hist.issueId.toString(),
    actor: actor
      ? {
          id: actor._id?.toString() || hist.actorUserId.toString(),
          firstName: actor.firstName || '',
          lastName: actor.lastName || '',
          username: actor.username || '',
          avatarUrl: actor.avatarUrl || null,
        }
      : null,
    field: hist.field,
    oldValue: hist.oldValue,
    newValue: hist.newValue,
    oldValueLabel: hist.oldValueLabel,
    newValueLabel: hist.newValueLabel,
    createdAt: hist.createdAt.toISOString(),
  };
}
