import type { Request, Response } from 'express';
import { Types } from 'mongoose';

import { issueRepository } from '@/repositories/issue.repository';
import { issueCommentRepository } from '@/repositories/issueComment.repository';
import { issueAttachmentRepository } from '@/repositories/issueAttachment.repository';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { issueRelationRepository } from '@/repositories/issueRelation.repository';
import { issueChecklistRepository } from '@/repositories/issueChecklist.repository';
import { issueTimeLogRepository } from '@/repositories/issueTimeLog.repository';
import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { issueHistoryRepository } from '@/repositories/issueHistory.repository';
import { issueService } from '@/services/issue.service';
import { attachmentService } from '@/services/attachment.service';
import { timeTrackingService } from '@/services/timeTracking.service';
import { activityService } from '@/services/activity.service';
import { socketService } from '@/socket/socketServer';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import {
  toIssueDto,
  toIssueCommentDto,
  toIssueAttachmentDto,
  toIssueWatcherDto,
  toIssueRelationDto,
  toIssueChecklistDto,
  toIssueTimeLogDto,
  toIssueActivityDto,
  toIssueHistoryDto,
} from '@/utils/issueMapper.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

function requireIssue(req: Request): NonNullable<Request['issue']> {
  if (!req.issue) {
    throw new ApiError(500, 'Route is missing requireIssueAccess middleware');
  }
  return req.issue;
}

// ── Issues CRUD ──────────────────────────────────────────────────────────

export async function createIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = await issueService.createIssue(req.body, auth.userId);
  const dto = toIssueDto(issue);
  
  socketService.broadcastToWorkspace(issue.workspaceId.toString(), 'issue:created', { issue: dto });
  
  sendSuccess(res, { statusCode: 201, message: 'Issue created', data: { issue: dto } });
}

export async function listIssues(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = (req.validatedQuery ?? {}) as any;

  let labelIds: Types.ObjectId[] | undefined;
  if (query.labelIds) {
    labelIds = query.labelIds.split(',').map((id: string) => new Types.ObjectId(id));
  }

  const result = await issueRepository.list(
    {
      ...query,
      labelIds,
    },
    query.cursor,
    query.limit || 20,
    query.sort || 'created',
    auth.userId,
  );

  sendSuccess(res, {
    message: 'Issues list retrieved',
    data: {
      items: result.items.map(toIssueDto),
      nextCursor: result.nextCursor,
    },
  });
}

export async function getIssue(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const issue = await issueRepository.findById(context.id);
  if (!issue) {
    throw new ApiError(404, 'Issue not found');
  }

  let epicProgress = undefined;
  if (issue.issueType === 'epic') {
    const stats = await issueRepository.countByEpic(issue._id);
    const timeline = await issueRepository.findTimelineAndMembersByEpic(issue._id);
    epicProgress = {
      ...stats,
      ...timeline,
    };
  }

  sendSuccess(res, {
    message: 'Issue retrieved',
    data: {
      issue: toIssueDto(issue),
      epicProgress,
    },
  });
}

export async function updateIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const issue = await issueService.updateIssue(context.id, req.body, auth.userId);
  const dto = toIssueDto(issue);

  socketService.broadcastToIssue(issue._id.toString(), 'issue:updated', { issue: dto });
  socketService.broadcastToWorkspace(issue.workspaceId.toString(), 'issue:updated', { issue: dto });

  sendSuccess(res, { message: 'Issue updated', data: { issue: dto } });
}

export async function deleteIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  
  socketService.broadcastToIssue(context.id, 'issue:deleted', { issueId: context.id });
  socketService.broadcastToWorkspace(context.workspaceId, 'issue:deleted', { issueId: context.id });

  await issueService.deleteIssue(context.id, auth.userId);
  sendSuccess(res, { message: 'Issue deleted successfully' });
}

export async function archiveIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const issue = await issueService.archiveIssue(context.id, auth.userId);
  const dto = toIssueDto(issue);

  socketService.broadcastToIssue(context.id, 'issue:updated', { issue: dto });
  socketService.broadcastToWorkspace(issue.workspaceId.toString(), 'issue:updated', { issue: dto });

  sendSuccess(res, { message: 'Issue archived', data: { issue: dto } });
}

export async function restoreIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const issue = await issueService.restoreIssue(context.id, auth.userId);
  const dto = toIssueDto(issue);

  socketService.broadcastToIssue(context.id, 'issue:updated', { issue: dto });
  socketService.broadcastToWorkspace(issue.workspaceId.toString(), 'issue:updated', { issue: dto });

  sendSuccess(res, { message: 'Issue restored', data: { issue: dto } });
}

export async function duplicateIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const issue = await issueService.duplicateIssue(context.id, auth.userId);
  const dto = toIssueDto(issue);

  socketService.broadcastToWorkspace(issue.workspaceId.toString(), 'issue:created', { issue: dto });

  sendSuccess(res, { statusCode: 201, message: 'Issue duplicated', data: { issue: dto } });
}

export async function moveIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const { targetProjectId } = req.body;
  const issue = await issueService.moveIssue(context.id, targetProjectId, auth.userId);
  const dto = toIssueDto(issue);

  socketService.broadcastToIssue(context.id, 'issue:moved', { issue: dto });
  socketService.broadcastToWorkspace(issue.workspaceId.toString(), 'issue:moved', { issue: dto });

  sendSuccess(res, { message: 'Issue moved', data: { issue: dto } });
}

export async function mergeIssues(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const { sourceIssueId } = req.body;
  const target = await issueService.mergeIssues(context.id, sourceIssueId, auth.userId);
  const dto = toIssueDto(target);

  socketService.broadcastToIssue(context.id, 'issue:updated', { issue: dto });
  socketService.broadcastToIssue(sourceIssueId, 'issue:deleted', { issueId: sourceIssueId });

  sendSuccess(res, { message: 'Issues merged successfully', data: { issue: dto } });
}

// ── Comments ─────────────────────────────────────────────────────────────

export async function createComment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const { content, parentId } = req.body;

  const comment = await issueCommentRepository.create({
    issueId: new Types.ObjectId(context.id),
    authorId: new Types.ObjectId(auth.userId),
    content,
    parentId: parentId ? new Types.ObjectId(parentId) : null,
  });

  await activityService.logActivity(context.id, req.project!.workspaceId, context.projectId, auth.userId, 'comment.added', {
    commentId: comment._id.toString(),
  });

  const populated = await issueCommentRepository.findByIdPopulated(comment._id);
  const dto = toIssueCommentDto(populated!);

  socketService.broadcastToIssue(context.id, 'comment:created', { comment: dto });

  sendSuccess(res, { statusCode: 201, message: 'Comment added', data: { comment: dto } });
}

export async function updateComment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const commentId = String(req.params.id);

  const comment = await issueCommentRepository.findById(commentId);
  if (!comment) {
    throw new ApiError(404, 'Comment not found');
  }

  if (comment.authorId.toString() !== auth.userId) {
    throw new ApiError(403, 'Unauthorized to edit this comment');
  }

  const updated = await issueCommentRepository.updateById(commentId, { content: req.body.content });
  const populated = await issueCommentRepository.findByIdPopulated(updated!._id);
  const dto = toIssueCommentDto(populated!);

  socketService.broadcastToIssue(comment.issueId.toString(), 'comment:updated', { comment: dto });

  sendSuccess(res, { message: 'Comment updated', data: { comment: dto } });
}

export async function deleteComment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const commentId = String(req.params.id);

  const comment = await issueCommentRepository.findById(commentId);
  if (!comment) {
    throw new ApiError(404, 'Comment not found');
  }

  if (comment.authorId.toString() !== auth.userId && req.projectMember?.role !== 'owner' && req.projectMember?.role !== 'manager') {
    throw new ApiError(403, 'Unauthorized to delete this comment');
  }

  await issueCommentRepository.deleteById(commentId);

  socketService.broadcastToIssue(comment.issueId.toString(), 'comment:deleted', { commentId });

  sendSuccess(res, { message: 'Comment deleted successfully' });
}

// ── Watchers ─────────────────────────────────────────────────────────────

export async function addWatcher(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const userId = req.body.userId || auth.userId;

  await issueWatcherRepository.addWatcher(context.id, userId);
  sendSuccess(res, { message: 'Watching issue' });
}

export async function removeWatcher(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const userId = String(req.params.userId);

  await issueWatcherRepository.removeWatcher(context.id, userId);
  sendSuccess(res, { message: 'Stopped watching issue' });
}

// ── Attachments ──────────────────────────────────────────────────────────

export async function uploadAttachment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const file = req.file;

  if (!file) {
    throw new ApiError(422, 'File upload is required');
  }

  const attachment = await attachmentService.uploadAttachment(context.id, req.body.commentId, auth.userId, file);
  const dto = toIssueAttachmentDto(attachment);

  socketService.broadcastToIssue(context.id, 'attachment:created', { attachment: dto });

  sendSuccess(res, { statusCode: 201, message: 'Attachment uploaded', data: { attachment: dto } });
}

export async function deleteAttachment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const attachmentId = String(req.params.id);

  const attachment = await issueAttachmentRepository.findById(attachmentId);
  if (!attachment) {
    throw new ApiError(404, 'Attachment not found');
  }

  await attachmentService.deleteAttachment(attachmentId, auth.userId);

  socketService.broadcastToIssue(attachment.issueId.toString(), 'attachment:deleted', { attachmentId });

  sendSuccess(res, { message: 'Attachment deleted successfully' });
}

// ── Checklists ───────────────────────────────────────────────────────────

export async function createChecklistItem(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const item = await issueChecklistRepository.create({
    issueId: new Types.ObjectId(context.id),
    title: req.body.title,
    isCompleted: req.body.isCompleted || false,
    order: req.body.order || 0,
    parentId: req.body.parentId ? new Types.ObjectId(req.body.parentId) : null,
  });
  const dto = toIssueChecklistDto(item);

  socketService.broadcastToIssue(context.id, 'checklist:created', { checklistItem: dto });

  sendSuccess(res, { statusCode: 201, message: 'Checklist item created', data: { checklistItem: dto } });
}

export async function updateChecklistItem(req: Request, res: Response): Promise<void> {
  const itemId = String(req.params.id);
  const item = await issueChecklistRepository.updateById(itemId, req.body);
  if (!item) {
    throw new ApiError(404, 'Checklist item not found');
  }
  const dto = toIssueChecklistDto(item);

  socketService.broadcastToIssue(item.issueId.toString(), 'checklist:updated', { checklistItem: dto });

  sendSuccess(res, { message: 'Checklist item updated', data: { checklistItem: dto } });
}

export async function deleteChecklistItem(req: Request, res: Response): Promise<void> {
  const itemId = String(req.params.id);
  
  const checklist = await issueChecklistRepository.findById(itemId);
  if (!checklist) {
    throw new ApiError(404, 'Checklist item not found');
  }

  await issueChecklistRepository.deleteById(itemId);

  socketService.broadcastToIssue(checklist.issueId.toString(), 'checklist:deleted', { checklistItemId: itemId });

  sendSuccess(res, { message: 'Checklist item deleted successfully' });
}

// ── Time Tracking ────────────────────────────────────────────────────────

export async function logTime(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const context = requireIssue(req);
  const { action, timeSpentSeconds, description, loggedAt } = req.body;

  if (action === 'start') {
    await timeTrackingService.startTimer(context.id, auth.userId);
    socketService.broadcastToIssue(context.id, 'timer:started', { userId: auth.userId });
    sendSuccess(res, { message: 'Timer started' });
  } else if (action === 'stop' || action === 'pause') {
    const isStop = action === 'stop';
    const log = await timeTrackingService.pauseOrStopTimer(context.id, auth.userId, description, isStop);
    
    socketService.broadcastToIssue(context.id, 'timer:stopped', { userId: auth.userId });
    
    sendSuccess(res, {
      message: isStop ? 'Timer stopped' : 'Timer paused',
      data: log ? { timeLog: toIssueTimeLogDto(log) } : undefined,
    });
  } else if (action === 'log') {
    const log = await timeTrackingService.logTimeManual(
      context.id,
      auth.userId,
      timeSpentSeconds,
      description,
      loggedAt ? new Date(loggedAt) : new Date(),
    );
    
    socketService.broadcastToIssue(context.id, 'time:logged', { timeLog: toIssueTimeLogDto(log) });

    sendSuccess(res, { statusCode: 201, message: 'Time logged manually', data: { timeLog: toIssueTimeLogDto(log) } });
  } else {
    throw new ApiError(422, 'Invalid time-tracking action');
  }
}

// ── Activities & Histories list ──────────────────────────────────────────

export async function listActivity(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const items = await issueActivityRepository.listForIssue(context.id);
  sendSuccess(res, { message: 'Activities list retrieved', data: { items: items.map(toIssueActivityDto) } });
}

export async function listHistory(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const items = await issueHistoryRepository.listForIssue(context.id);
  sendSuccess(res, { message: 'History list retrieved', data: { items: items.map(toIssueHistoryDto) } });
}

export async function listTimeLogs(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const items = await issueTimeLogRepository.listForIssue(context.id);
  sendSuccess(res, { message: 'Time logs retrieved', data: { items: items.map(toIssueTimeLogDto) } });
}

export async function listComments(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const items = await issueCommentRepository.listForIssue(context.id);
  sendSuccess(res, { message: 'Comments retrieved', data: { items: items.map(toIssueCommentDto) } });
}

export async function listAttachments(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const items = await issueAttachmentRepository.listForIssue(context.id);
  sendSuccess(res, { message: 'Attachments retrieved', data: { items: items.map(toIssueAttachmentDto) } });
}

export async function listChecklist(req: Request, res: Response): Promise<void> {
  const context = requireIssue(req);
  const items = await issueChecklistRepository.listForIssue(context.id);
  sendSuccess(res, { message: 'Checklist retrieved', data: { items: items.map(toIssueChecklistDto) } });
}

export const listWatchers = async (req: Request, res: Response): Promise<void> => {
  const context = requireIssue(req);
  const items = await issueWatcherRepository.listWatchers(context.id);
  sendSuccess(res, { message: 'Watchers retrieved', data: { items: items.map(toIssueWatcherDto) } });
};

export const createRelation = async (req: Request, res: Response): Promise<void> => {
  const context = requireIssue(req);
  const { relatedIssueId, type } = req.body;

  const relation = await issueRelationRepository.create({
    issueId: new Types.ObjectId(context.id),
    relatedIssueId: new Types.ObjectId(relatedIssueId),
    type,
  });

  await activityService.logActivity(context.id, req.project!.workspaceId, context.projectId, req.auth!.userId, 'relation.added', {
    relatedIssueId,
    type,
  });

  socketService.broadcastToIssue(context.id, 'relation:created', { relation: toIssueRelationDto(relation) });

  sendSuccess(res, { statusCode: 201, message: 'Relation created', data: { relation: toIssueRelationDto(relation) } });
};

export const deleteRelation = async (req: Request, res: Response): Promise<void> => {
  const context = requireIssue(req);
  const relatedIssueId = String(req.params.relatedIssueId);
  const type = String(req.params.type);

  await issueRelationRepository.delete(context.id, relatedIssueId, type);

  await activityService.logActivity(context.id, req.project!.workspaceId, context.projectId, req.auth!.userId, 'relation.deleted', {
    relatedIssueId,
    type,
  });

  socketService.broadcastToIssue(context.id, 'relation:deleted', { relatedIssueId, type });

  sendSuccess(res, { message: 'Relation link removed successfully' });
};

export const listRelations = async (req: Request, res: Response): Promise<void> => {
  const context = requireIssue(req);
  const items = await issueRelationRepository.listForIssue(context.id);
  
  const dtos = items.map((r) => {
    const issueId = r.issueId as any;
    const relatedIssueId = r.relatedIssueId as any;

    return {
      id: r._id.toString(),
      issueId: {
        id: issueId._id ? issueId._id.toString() : issueId.toString(),
        key: issueId.key,
        title: issueId.title,
        issueType: issueId.issueType,
      },
      relatedIssueId: {
        id: relatedIssueId._id ? relatedIssueId._id.toString() : relatedIssueId.toString(),
        key: relatedIssueId.key,
        title: relatedIssueId.title,
        issueType: relatedIssueId.issueType,
      },
      type: r.type,
      createdAt: r.createdAt.toISOString(),
    };
  });

  sendSuccess(res, { message: 'Relations retrieved', data: { items: dtos } });
};
