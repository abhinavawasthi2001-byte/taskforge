import type {
  ChecklistItemDto,
  IssueActivityDto,
  IssueAttachmentDto,
  IssueChecklistDto,
  IssueCommentDto,
  IssueDto,
  IssueHistoryDto,
  IssueListItemDto,
  IssueRelationDto,
  IssueTimeLogDto,
  IssueWatcherDto,
  UserSummaryDto,
} from '@/interfaces/issue.interface';
import type { IIssue } from '@/models/issue.model';
import type { IChecklistItem, IIssueChecklist } from '@/models/issueChecklist.model';
import type { IUser } from '@/models/user.model';
import type { IssueActivityWithActor } from '@/repositories/issueActivity.repository';
import type { IssueAttachmentWithUploader } from '@/repositories/issueAttachment.repository';
import type { IssueCommentWithAuthor } from '@/repositories/issueComment.repository';
import type { IssueHistoryWithActor } from '@/repositories/issueHistory.repository';
import type { IssueRelationWithIssue } from '@/repositories/issueRelation.repository';
import type { IssueTimeLogWithUser } from '@/repositories/issueTimeLog.repository';
import type { IssueWatcherWithUser } from '@/repositories/issueWatcher.repository';

export function toUserSummaryDto(user: IUser): UserSummaryDto {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    avatarUrl: user.avatarUrl,
  };
}

/** `usersById` must contain both `issue.assigneeId` (if set) and `issue.reporterId` — see `issue.service.ts#resolveUserSummaries`. */
export function toIssueListItemDto(issue: IIssue, usersById: Map<string, IUser>): IssueListItemDto {
  const reporter = usersById.get(issue.reporterId.toString());
  if (!reporter) {
    throw new Error(`toIssueListItemDto: reporter ${issue.reporterId.toString()} not resolved`);
  }
  const assignee = issue.assigneeId ? (usersById.get(issue.assigneeId.toString()) ?? null) : null;

  return {
    id: issue._id.toString(),
    projectId: issue.projectId.toString(),
    key: issue.key,
    sequenceNumber: issue.sequenceNumber,
    title: issue.title,
    type: issue.type,
    statusId: issue.statusId.toString(),
    priorityId: issue.priorityId ? issue.priorityId.toString() : null,
    labelIds: issue.labelIds.map((id) => id.toString()),
    assignee: assignee ? toUserSummaryDto(assignee) : null,
    reporter: toUserSummaryDto(reporter),
    epicId: issue.epicId ? issue.epicId.toString() : null,
    parentIssueId: issue.parentIssueId ? issue.parentIssueId.toString() : null,
    sprintId: issue.sprintId ? issue.sprintId.toString() : null,
    storyPoints: issue.storyPoints,
    startDate: issue.startDate ? issue.startDate.toISOString() : null,
    dueDate: issue.dueDate ? issue.dueDate.toISOString() : null,
    completedAt: issue.completedAt ? issue.completedAt.toISOString() : null,
    commentCount: issue.commentCount,
    attachmentCount: issue.attachmentCount,
    watcherCount: issue.watcherCount,
    subtaskCount: issue.subtaskCount,
    isArchived: issue.isArchived,
    isMerged: issue.isMerged,
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
  };
}

export function toIssueDto(
  issue: IIssue,
  usersById: Map<string, IUser>,
  loggedMinutes: number,
): IssueDto {
  return {
    ...toIssueListItemDto(issue, usersById),
    workspaceId: issue.workspaceId.toString(),
    description: issue.description,
    descriptionText: issue.descriptionText,
    originalEstimateMinutes: issue.originalEstimateMinutes,
    remainingEstimateMinutes: issue.remainingEstimateMinutes,
    environment: issue.environment,
    version: issue.version,
    fixVersion: issue.fixVersion,
    severity: issue.severity,
    reproducibility: issue.reproducibility,
    customFields: issue.customFields,
    mergedIntoIssueId: issue.mergedIntoIssueId ? issue.mergedIntoIssueId.toString() : null,
    archivedAt: issue.archivedAt ? issue.archivedAt.toISOString() : null,
    loggedMinutes,
  };
}

export function toIssueCommentDto(comment: IssueCommentWithAuthor): IssueCommentDto {
  return {
    id: comment._id.toString(),
    issueId: comment.issueId.toString(),
    parentCommentId: comment.parentCommentId ? comment.parentCommentId.toString() : null,
    body: comment.body,
    mentionedUserIds: comment.mentionedUserIds.map((id) => id.toString()),
    attachmentIds: comment.attachmentIds.map((id) => id.toString()),
    reactions: comment.reactions.map((reaction) => ({
      emoji: reaction.emoji,
      userIds: reaction.userIds.map((id) => id.toString()),
    })),
    isPinned: comment.isPinned,
    isResolved: comment.isResolved,
    resolvedBy: comment.resolvedBy ? comment.resolvedBy.toString() : null,
    resolvedAt: comment.resolvedAt ? comment.resolvedAt.toISOString() : null,
    isEdited: comment.isEdited,
    author: {
      id: comment.authorId._id.toString(),
      firstName: comment.authorId.firstName,
      lastName: comment.authorId.lastName,
      email: '',
      avatarUrl: comment.authorId.avatarUrl,
    },
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  };
}

export function toIssueAttachmentDto(attachment: IssueAttachmentWithUploader): IssueAttachmentDto {
  return {
    id: attachment._id.toString(),
    issueId: attachment.issueId.toString(),
    fileName: attachment.fileName,
    fileUrl: attachment.fileUrl,
    mimeType: attachment.mimeType,
    sizeBytes: attachment.sizeBytes,
    previousVersionId: attachment.previousVersionId
      ? attachment.previousVersionId.toString()
      : null,
    isLatest: attachment.isLatest,
    uploader: {
      id: attachment.uploadedBy._id.toString(),
      firstName: attachment.uploadedBy.firstName,
      lastName: attachment.uploadedBy.lastName,
      email: '',
      avatarUrl: attachment.uploadedBy.avatarUrl,
    },
    createdAt: attachment.createdAt.toISOString(),
  };
}

export function toIssueWatcherDto(watcher: IssueWatcherWithUser): IssueWatcherDto {
  return {
    id: watcher._id.toString(),
    user: {
      id: watcher.userId._id.toString(),
      firstName: watcher.userId.firstName,
      lastName: watcher.userId.lastName,
      email: watcher.userId.email,
      avatarUrl: watcher.userId.avatarUrl,
    },
    createdAt: watcher.createdAt.toISOString(),
  };
}

export function toIssueRelationDto(relation: IssueRelationWithIssue): IssueRelationDto {
  return {
    id: relation._id.toString(),
    type: relation.type,
    relatedIssue: {
      id: relation.relatedIssue._id.toString(),
      key: relation.relatedIssue.key,
      title: relation.relatedIssue.title,
      type: relation.relatedIssue.type as IssueRelationDto['relatedIssue']['type'],
      statusId: relation.relatedIssue.statusId.toString(),
    },
    createdAt: relation.createdAt.toISOString(),
  };
}

function toChecklistItemDto(item: IChecklistItem): ChecklistItemDto {
  return {
    id: item._id.toString(),
    text: item.text,
    isDone: item.isDone,
    order: item.order,
    parentItemId: item.parentItemId ? item.parentItemId.toString() : null,
    completedBy: item.completedBy ? item.completedBy.toString() : null,
    completedAt: item.completedAt ? item.completedAt.toISOString() : null,
  };
}

export function toIssueChecklistDto(checklist: IIssueChecklist): IssueChecklistDto {
  return {
    id: checklist._id.toString(),
    issueId: checklist.issueId.toString(),
    title: checklist.title,
    order: checklist.order,
    items: checklist.items.map(toChecklistItemDto),
    doneCount: checklist.items.filter((item) => item.isDone).length,
    totalCount: checklist.items.length,
    createdAt: checklist.createdAt.toISOString(),
    updatedAt: checklist.updatedAt.toISOString(),
  };
}

export function toIssueTimeLogDto(log: IssueTimeLogWithUser): IssueTimeLogDto {
  return {
    id: log._id.toString(),
    issueId: log.issueId.toString(),
    type: log.type,
    minutes: log.minutes,
    startedAt: log.startedAt ? log.startedAt.toISOString() : null,
    stoppedAt: log.stoppedAt ? log.stoppedAt.toISOString() : null,
    description: log.description,
    loggedAt: log.loggedAt.toISOString(),
    user: {
      id: log.userId._id.toString(),
      firstName: log.userId.firstName,
      lastName: log.userId.lastName,
      email: '',
      avatarUrl: log.userId.avatarUrl,
    },
    createdAt: log.createdAt.toISOString(),
  };
}

export function toIssueActivityDto(activity: IssueActivityWithActor): IssueActivityDto {
  return {
    id: activity._id.toString(),
    action: activity.action,
    metadata: activity.metadata,
    actor: {
      id: activity.actorUserId._id.toString(),
      firstName: activity.actorUserId.firstName,
      lastName: activity.actorUserId.lastName,
      email: '',
      avatarUrl: activity.actorUserId.avatarUrl,
    },
    createdAt: activity.createdAt.toISOString(),
  };
}

export function toIssueHistoryDto(history: IssueHistoryWithActor): IssueHistoryDto {
  return {
    id: history._id.toString(),
    changes: history.changes.map((change) => ({
      field: change.field,
      oldValueDisplay: change.oldValueDisplay,
      newValueDisplay: change.newValueDisplay,
    })),
    actor: {
      id: history.actorUserId._id.toString(),
      firstName: history.actorUserId.firstName,
      lastName: history.actorUserId.lastName,
      email: '',
      avatarUrl: history.actorUserId.avatarUrl,
    },
    createdAt: history.createdAt.toISOString(),
  };
}
