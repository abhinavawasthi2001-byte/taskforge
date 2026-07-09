import type { Request, Response } from 'express';

import { issueTimeLogService } from '@/services/issueTimeLog.service';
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

/** POST /api/issues/:id/time-log — manual entry (the spec's one literal time-tracking endpoint). */
export async function logManualTime(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const log = await issueTimeLogService.logManual(issue.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Time logged', data: { log } });
}

/** GET /api/issues/:id/time-log — Time History (addition). */
export async function listTimeLogs(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const query = (req.validatedQuery ?? {}) as { cursor?: string; limit?: number };
  const page = await issueTimeLogService.list(issue.id, query);
  sendSuccess(res, { message: 'Time logs fetched', data: page });
}

/** POST /api/issues/:id/time-log/start (addition). */
export async function startTimer(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const log = await issueTimeLogService.startTimer(issue.id, auth.userId);
  sendSuccess(res, { statusCode: 201, message: 'Timer started', data: { log } });
}

/** POST /api/issues/:id/time-log/pause (addition) — see issueTimeLog.service.ts#stopTimer's doc comment for why this and stop share an implementation. */
export async function pauseTimer(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const log = await issueTimeLogService.stopTimer(issue.id, auth.userId);
  sendSuccess(res, { message: 'Timer paused', data: { log } });
}

/** POST /api/issues/:id/time-log/stop (addition). */
export async function stopTimer(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const log = await issueTimeLogService.stopTimer(issue.id, auth.userId);
  sendSuccess(res, { message: 'Timer stopped', data: { log } });
}

/** GET /api/issues/:id/time-log/running (addition) — lets the UI restore an in-progress timer on page load. */
export async function getRunningTimer(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const log = await issueTimeLogService.getRunningTimer(issue.id, auth.userId);
  sendSuccess(res, { message: 'Running timer fetched', data: { log } });
}
