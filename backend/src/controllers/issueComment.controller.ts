import type { Request, Response } from 'express';

import { issueCommentService } from '@/services/issueComment.service';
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

/** POST /api/issues/:id/comments */
export async function createComment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const comment = await issueCommentService.create(issue.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Comment added', data: { comment } });
}

/** GET /api/issues/:id/comments */
export async function listComments(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const query = (req.validatedQuery ?? {}) as { cursor?: string; limit?: number };
  const page = await issueCommentService.list(issue.id, query);
  sendSuccess(res, { message: 'Comments fetched', data: page });
}

/** PATCH /api/issues/comments/:id */
export async function updateComment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const comment = await issueCommentService.update(req.params.id as string, auth.userId, req.body);
  sendSuccess(res, { message: 'Comment updated', data: { comment } });
}

/** DELETE /api/issues/comments/:id */
export async function deleteComment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await issueCommentService.remove(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Comment deleted' });
}

/** POST /api/issues/comments/:id/react */
export async function reactToComment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const comment = await issueCommentService.react(
    req.params.id as string,
    auth.userId,
    (req.body as { emoji: string }).emoji,
  );
  sendSuccess(res, { message: 'Reaction updated', data: { comment } });
}
