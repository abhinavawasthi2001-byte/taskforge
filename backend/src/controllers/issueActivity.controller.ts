import type { Request, Response } from 'express';

import { issueActivityService } from '@/services/issueActivity.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireIssue(req: Request): NonNullable<Request['issue']> {
  if (!req.issue) {
    throw new ApiError(500, 'Route is missing requireIssueAccess middleware');
  }
  return req.issue;
}

/** GET /api/issues/:id/activity */
export async function getIssueActivity(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const query = (req.validatedQuery ?? {}) as { cursor?: string; limit?: number };
  const page = await issueActivityService.listActivity(issue.id, query);
  sendSuccess(res, { message: 'Activity fetched', data: page });
}

/** GET /api/issues/:id/history */
export async function getIssueHistory(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const query = (req.validatedQuery ?? {}) as { cursor?: string; limit?: number };
  const page = await issueActivityService.listHistory(issue.id, query);
  sendSuccess(res, { message: 'History fetched', data: page });
}
