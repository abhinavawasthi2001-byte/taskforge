import type { Request, Response } from 'express';

import { issueChecklistService } from '@/services/issueChecklist.service';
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

/** GET /api/issues/:id/checklists */
export async function listChecklists(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const checklists = await issueChecklistService.list(issue.id);
  sendSuccess(res, { message: 'Checklists fetched', data: { checklists } });
}

/** POST /api/issues/:id/checklists */
export async function createChecklist(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const checklist = await issueChecklistService.create(
    issue.id,
    auth.userId,
    (req.body as { title: string }).title,
  );
  sendSuccess(res, { statusCode: 201, message: 'Checklist created', data: { checklist } });
}

/** PATCH /api/issues/checklists/:id */
export async function updateChecklist(req: Request, res: Response): Promise<void> {
  const checklist = await issueChecklistService.update(req.params.id as string, req.body);
  sendSuccess(res, { message: 'Checklist updated', data: { checklist } });
}

/** DELETE /api/issues/checklists/:id */
export async function deleteChecklist(req: Request, res: Response): Promise<void> {
  await issueChecklistService.remove(req.params.id as string);
  sendSuccess(res, { message: 'Checklist deleted' });
}

/** POST /api/issues/checklists/:id/items */
export async function addChecklistItem(req: Request, res: Response): Promise<void> {
  const checklist = await issueChecklistService.addItem(req.params.id as string, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Checklist item added', data: { checklist } });
}

/** PATCH /api/issues/checklists/:id/items/:itemId */
export async function updateChecklistItem(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const checklist = await issueChecklistService.updateItem(
    req.params.id as string,
    req.params.itemId as string,
    auth.userId,
    req.body,
  );
  sendSuccess(res, { message: 'Checklist item updated', data: { checklist } });
}

/** DELETE /api/issues/checklists/:id/items/:itemId */
export async function deleteChecklistItem(req: Request, res: Response): Promise<void> {
  const checklist = await issueChecklistService.removeItem(
    req.params.id as string,
    req.params.itemId as string,
  );
  sendSuccess(res, { message: 'Checklist item removed', data: { checklist } });
}
