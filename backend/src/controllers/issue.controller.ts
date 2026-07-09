import type { Request, Response } from 'express';

import { issueService } from '@/services/issue.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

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

/** POST /api/issues */
export async function createIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = await issueService.create(auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Issue created', data: { issue } });
}

/** GET /api/issues */
export async function listIssues(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as { workspaceId: string } & Record<string, unknown>;
  const page = await issueService.listForWorkspace(auth.userId, query.workspaceId, query);
  sendSuccess(res, { message: 'Issues fetched', data: page });
}

/** GET /api/issues/:id */
export async function getIssue(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const dto = await issueService.getById(issue.id);
  sendSuccess(res, { message: 'Issue fetched', data: { issue: dto } });
}

/** PATCH /api/issues/:id — reporters/guests may only edit issues they reported; everyone else in the project may edit any issue (both gated by `issue:edit` at the route level first). */
export async function updateIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  issueService.assertCanEditIssue(req.projectMember?.role ?? null, issue.reporterId, auth.userId);
  const dto = await issueService.update(issue.id, req.body, auth.userId);
  sendSuccess(res, { message: 'Issue updated', data: { issue: dto } });
}

/** DELETE /api/issues/:id */
export async function deleteIssue(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  await issueService.remove(issue.id);
  sendSuccess(res, { message: 'Issue deleted' });
}

/** POST /api/issues/:id/archive */
export async function archiveIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  await issueService.archive(issue.id, auth.userId);
  sendSuccess(res, { message: 'Issue archived' });
}

/** POST /api/issues/:id/restore */
export async function restoreIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  await issueService.restore(issue.id, auth.userId);
  sendSuccess(res, { message: 'Issue restored' });
}

/** POST /api/issues/:id/duplicate AND POST /api/issues/:id/clone — same handler, see issue.service.ts#duplicate. */
export async function duplicateIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const dto = await issueService.duplicate(issue.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Issue duplicated', data: { issue: dto } });
}

/** POST /api/issues/:id/move */
export async function moveIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const dto = await issueService.move(issue.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Issue moved', data: { issue: dto } });
}

/** POST /api/issues/:id/convert */
export async function convertIssueType(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const dto = await issueService.convertType(issue.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Issue type converted', data: { issue: dto } });
}

/** POST /api/issues/:id/merge */
export async function mergeIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const dto = await issueService.merge(issue.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Issue merged', data: { issue: dto } });
}

/** GET /api/issues/:id/subtasks */
export async function listSubtasks(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const items = await issueService.listSubtasks(issue.id);
  sendSuccess(res, { message: 'Subtasks fetched', data: { items } });
}

/** GET /api/issues/:id/epic-children */
export async function listEpicChildren(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const items = await issueService.listEpicChildren(issue.id);
  sendSuccess(res, { message: 'Epic children fetched', data: { items } });
}

/** GET /api/issues/stats?projectId= */
export async function getIssueStats(req: Request, res: Response): Promise<void> {
  const query = req.validatedQuery as { projectId?: string } | undefined;
  if (!query?.projectId) {
    throw new ApiError(422, 'projectId is required');
  }
  const stats = await issueService.getStatsForProject(query.projectId);
  sendSuccess(res, { message: 'Issue stats fetched', data: { stats } });
}
