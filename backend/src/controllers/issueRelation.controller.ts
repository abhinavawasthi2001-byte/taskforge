import type { Request, Response } from 'express';

import type { IssueRelationType } from '@/constants/issue.constants';
import { issueRelationService } from '@/services/issueRelation.service';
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

/** GET /api/issues/:id/relations */
export async function listRelations(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const relations = await issueRelationService.list(issue.id);
  sendSuccess(res, { message: 'Relations fetched', data: { relations } });
}

/** POST /api/issues/:id/relations */
export async function createRelation(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const body = req.body as { relatedIssueId: string; type: IssueRelationType };
  const relation = await issueRelationService.create(
    issue.id,
    auth.userId,
    body.relatedIssueId,
    body.type,
  );
  sendSuccess(res, { statusCode: 201, message: 'Relation created', data: { relation } });
}

/** DELETE /api/issues/:id/relations/:relationId */
export async function deleteRelation(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  await issueRelationService.remove(issue.id, req.params.relationId as string);
  sendSuccess(res, { message: 'Relation removed' });
}
