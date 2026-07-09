import type { Request } from 'express';

import type { IProject } from '@/models/project.model';
import type { IProjectMember } from '@/models/projectMember.model';
import { issueAttachmentRepository } from '@/repositories/issueAttachment.repository';
import { issueChecklistRepository } from '@/repositories/issueChecklist.repository';
import { issueCommentRepository } from '@/repositories/issueComment.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';

/**
 * Issue routes are flat (`/api/issues/:id`, matching the spec's literal
 * endpoint list) rather than nested under `/projects/:id`, so — unlike
 * `projectAccess.middleware.ts`, which starts from a project id already
 * in the URL — this resolves the SAME visibility-tiered access starting
 * from the issue: load the issue, then its project, then apply Phase 4's
 * exact rule (`private` needs an explicit `ProjectMember`; `public`/
 * `internal` grant any workspace member view-only access). This
 * duplicates a small amount of logic from `requireProjectAccess` rather
 * than refactoring that Phase 4 file — see docs/phase-5-issues.md.
 */
async function resolveProjectAccess(
  project: IProject,
  userId: string,
  notFoundMessage: string,
): Promise<IProjectMember | null> {
  const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
    project.workspaceId,
    userId,
  );
  if (!workspaceMembership || workspaceMembership.status === 'suspended') {
    throw new ApiError(404, notFoundMessage);
  }

  const membership = await projectMemberRepository.findByProjectAndUser(project._id, userId);

  if (project.visibility === 'private' && (!membership || membership.status === 'suspended')) {
    throw new ApiError(404, notFoundMessage);
  }
  if (membership && membership.status === 'suspended') {
    throw new ApiError(403, 'Your access to this project has been suspended');
  }

  return membership;
}

/** Mount on every `/:id` issue route. Attaches `req.issue`, `req.project`, and `req.projectMember` (the last two using Phase 4's own `Express.Request` augmentation, so `requireProjectPermission`/`requireProjectRole` work unmodified on issue routes). */
export const requireIssueAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const issue = await issueRepository.findById(req.params.id as string);
  if (!issue) {
    throw new ApiError(404, 'Issue not found');
  }

  const project = await projectRepository.findById(issue.projectId);
  if (!project) {
    throw new ApiError(404, 'Issue not found');
  }

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Issue not found');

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
  req.issue = {
    id: issue._id.toString(),
    projectId: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
    reporterId: issue.reporterId.toString(),
    assigneeId: issue.assigneeId ? issue.assigneeId.toString() : null,
  };

  next();
});

/** For `POST /api/issues`, which takes `projectId` from the body (no issue exists yet). */
export const requireProjectAccessForIssueCreate = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const projectId = (req.body as { projectId?: string } | undefined)?.projectId;
  if (!projectId) {
    throw new ApiError(422, 'projectId is required');
  }

  const project = await projectRepository.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Project not found');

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
 * Shared by `requireCommentAccess`/`requireChecklistAccess`/
 * `requireAttachmentAccess` below — the spec's PATCH/DELETE endpoints
 * for these three sub-resources are flat (`/api/issues/comments/:id`,
 * not `/api/issues/:id/comments/:commentId`), so each needs to resolve
 * the OWNING issue's project before any permission check can run.
 */
async function attachIssueAndProjectContext(req: Request, issueId: string): Promise<void> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  const issue = await issueRepository.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Not found');
  }
  const project = await projectRepository.findById(issue.projectId);
  if (!project) {
    throw new ApiError(404, 'Not found');
  }
  const membership = await resolveProjectAccess(project, req.auth.userId, 'Not found');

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
  req.issue = {
    id: issue._id.toString(),
    projectId: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
    reporterId: issue.reporterId.toString(),
    assigneeId: issue.assigneeId ? issue.assigneeId.toString() : null,
  };
}

/** Mount on `/comments/:id` routes. */
export const requireCommentAccess = asyncHandler(async (req, _res, next) => {
  const comment = await issueCommentRepository.findById(req.params.id as string);
  if (!comment || comment.isDeleted) {
    throw new ApiError(404, 'Comment not found');
  }
  await attachIssueAndProjectContext(req, comment.issueId.toString());
  next();
});

/** Mount on `/checklists/:id` routes. */
export const requireChecklistAccess = asyncHandler(async (req, _res, next) => {
  const checklist = await issueChecklistRepository.findById(req.params.id as string);
  if (!checklist) {
    throw new ApiError(404, 'Checklist not found');
  }
  await attachIssueAndProjectContext(req, checklist.issueId.toString());
  next();
});

/** Mount on `/attachments/:id` routes. */
export const requireAttachmentAccess = asyncHandler(async (req, _res, next) => {
  const attachment = await issueAttachmentRepository.findById(req.params.id as string);
  if (!attachment) {
    throw new ApiError(404, 'Attachment not found');
  }
  await attachIssueAndProjectContext(req, attachment.issueId.toString());
  next();
});

/** For `GET /api/issues/stats`, an addition (not in the spec's literal list) powering the project dashboard's issue counters — takes `projectId` from the query string. */
export const requireProjectAccessForIssueStats = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  const projectId = (req.validatedQuery as { projectId?: string } | undefined)?.projectId;
  if (!projectId) {
    throw new ApiError(422, 'projectId is required');
  }
  const project = await projectRepository.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
  await resolveProjectAccess(project, req.auth.userId, 'Project not found');
  next();
});

/** For `GET /api/issues`, which takes `workspaceId` (required) and an optional `projectId` from the query string. */
export const requireWorkspaceAccessForIssueList = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const query = req.validatedQuery as { workspaceId?: string; projectId?: string } | undefined;
  const workspaceId = query?.workspaceId;
  if (!workspaceId) {
    throw new ApiError(422, 'workspaceId is required');
  }

  const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
    workspaceId,
    req.auth.userId,
  );
  if (!workspaceMembership || workspaceMembership.status === 'suspended') {
    throw new ApiError(404, 'Workspace not found');
  }
  req.workspaceMember = {
    id: workspaceMembership._id.toString(),
    workspaceId: workspaceMembership.workspaceId.toString(),
    role: workspaceMembership.role,
  };

  if (query?.projectId) {
    const project = await projectRepository.findById(query.projectId);
    if (!project || project.workspaceId.toString() !== workspaceId) {
      throw new ApiError(404, 'Project not found');
    }
    const membership = await resolveProjectAccess(project, req.auth.userId, 'Project not found');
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
  }

  next();
});
