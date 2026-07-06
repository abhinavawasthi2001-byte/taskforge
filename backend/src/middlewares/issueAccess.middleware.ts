import type { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';

import {
  IMPLICIT_VIEWER_PERMISSIONS,
  PROJECT_ROLE_PERMISSIONS,
  type ProjectPermission,
} from '@/constants/projectRoles.constants';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { issueCommentRepository } from '@/repositories/issueComment.repository';
import { issueAttachmentRepository } from '@/repositories/issueAttachment.repository';
import { issueChecklistRepository } from '@/repositories/issueChecklist.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';
import { requireProjectAccess } from './projectAccess.middleware';

/**
 * Loads the issue, verifies the caller belongs to its parent workspace,
 * and asserts access based on visibility of the containing project.
 * Attaches req.issue, req.project, and req.projectMember (if exists).
 */
export const requireIssueAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  // Resolve issue ID from parameters, body, or query
  const issueId = (req.params.id || req.body.issueId || req.query.issueId) as string;
  if (!issueId) {
    throw new ApiError(422, 'Issue ID is required');
  }

  if (!Types.ObjectId.isValid(issueId)) {
    throw new ApiError(400, 'Invalid Issue ID format');
  }

  const issue = await issueRepository.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Issue not found');
  }

  const project = await projectRepository.findById(issue.projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
    issue.workspaceId,
    req.auth.userId,
  );
  if (!workspaceMembership || workspaceMembership.status === 'suspended') {
    throw new ApiError(404, 'Issue not found');
  }

  const membership = await projectMemberRepository.findByProjectAndUser(
    issue.projectId,
    req.auth.userId,
  );

  if (project.visibility === 'private' && (!membership || membership.status === 'suspended')) {
    throw new ApiError(404, 'Issue not found');
  }
  if (membership && membership.status === 'suspended') {
    throw new ApiError(403, 'Your access to this project has been suspended');
  }

  req.issue = {
    id: issue._id.toString(),
    key: issue.key,
    workspaceId: issue.workspaceId.toString(),
    projectId: issue.projectId.toString(),
  };

  req.project = {
    id: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
    visibility: project.visibility,
  };

  if (membership) {
    req.projectMember = {
      id: membership._id.toString(),
      projectId: project._id.toString(),
      workspaceId: project.workspaceId.toString(),
      role: membership.role,
      isFavorite: membership.isFavorite,
      isPinned: membership.isPinned,
    };
  }

  next();
});

/**
 * Asserts the caller has the required project-level issue permissions.
 * Mount after requireIssueAccess.
 */
export function requireIssuePermission(...permissions: ProjectPermission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.issue || !req.project) {
      next(new ApiError(500, 'requireIssuePermission used without requireIssueAccess'));
      return;
    }

    const granted = req.projectMember
      ? PROJECT_ROLE_PERMISSIONS[req.projectMember.role]
      : IMPLICIT_VIEWER_PERMISSIONS;
    const missing = permissions.filter((permission) => !granted.includes(permission));

    if (missing.length > 0) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }
    next();
  };
}

/**
 * Custom project access resolver for issue creation.
 * Reads projectId from req.body, temporarily hooks it to req.params.id to reuse requireProjectAccess.
 */
export const requireProjectAccessForCreate = asyncHandler(async (req, res, next) => {
  const projectId = req.body.projectId;
  if (!projectId) {
    throw new ApiError(422, 'projectId is required');
  }
  const originalParamId = req.params.id;
  req.params.id = projectId;
  
  return requireProjectAccess(req, res, (err) => {
    req.params.id = originalParamId; // Restore original param
    next(err);
  });
});

/**
 * Validates workspace membership for listing issues (workspaceId travels in req.query).
 */
export const requireWorkspaceMemberForIssueList = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const workspaceId = (req.query.workspaceId || req.body.workspaceId) as string;
  if (!workspaceId) {
    throw new ApiError(422, 'workspaceId is required');
  }

  const membership = await workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, req.auth.userId);
  if (!membership || membership.status === 'suspended') {
    throw new ApiError(404, 'Workspace not found');
  }

  next();
});

/**
 * Access guard for flat comment routes (e.g. PATCH /api/issues/comments/:id).
 * Resolves the parent issueId to assert issue view/comment rights.
 */
export const requireCommentAccess = asyncHandler(async (req, res, next) => {
  const commentId = req.params.id as string;
  const comment = await issueCommentRepository.findById(commentId);
  if (!comment) {
    throw new ApiError(404, 'Comment not found');
  }

  const originalParamId = req.params.id;
  req.params.id = comment.issueId.toString();

  return requireIssueAccess(req, res, (err) => {
    req.params.id = originalParamId;
    next(err);
  });
});

/**
 * Access guard for flat attachment routes (e.g. DELETE /api/issues/attachments/:id).
 */
export const requireAttachmentAccess = asyncHandler(async (req, res, next) => {
  const attachmentId = req.params.id as string;
  const attachment = await issueAttachmentRepository.findById(attachmentId);
  if (!attachment) {
    throw new ApiError(404, 'Attachment not found');
  }

  const originalParamId = req.params.id;
  req.params.id = attachment.issueId.toString();

  return requireIssueAccess(req, res, (err) => {
    req.params.id = originalParamId;
    next(err);
  });
});

/**
 * Access guard for flat checklist routes (e.g. PATCH /api/issues/checklists/:id).
 */
export const requireChecklistAccess = asyncHandler(async (req, res, next) => {
  const checklistId = req.params.id as string;
  const checklist = await issueChecklistRepository.findById(checklistId);
  if (!checklist) {
    throw new ApiError(404, 'Checklist item not found');
  }

  const originalParamId = req.params.id;
  req.params.id = checklist.issueId.toString();

  return requireIssueAccess(req, res, (err) => {
    req.params.id = originalParamId;
    next(err);
  });
});
