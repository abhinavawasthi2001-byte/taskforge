import type { Request, Response } from 'express';

import { issueBulkService } from '@/services/issueBulk.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

/** POST /api/issues/bulk/assign */
export async function bulkAssign(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const result = await issueBulkService.assign(auth.userId, req.body);
  sendSuccess(res, { message: 'Bulk assign complete', data: result });
}

/** POST /api/issues/bulk/status */
export async function bulkStatus(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const result = await issueBulkService.status(auth.userId, req.body);
  sendSuccess(res, { message: 'Bulk status update complete', data: result });
}

/** POST /api/issues/bulk/priority */
export async function bulkPriority(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const result = await issueBulkService.priority(auth.userId, req.body);
  sendSuccess(res, { message: 'Bulk priority update complete', data: result });
}

/** POST /api/issues/bulk/labels */
export async function bulkLabels(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const result = await issueBulkService.labels(auth.userId, req.body);
  sendSuccess(res, { message: 'Bulk label update complete', data: result });
}

/** POST /api/issues/bulk/archive */
export async function bulkArchive(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const result = await issueBulkService.archive(auth.userId, req.body);
  sendSuccess(res, { message: 'Bulk archive complete', data: result });
}

/** POST /api/issues/bulk/delete */
export async function bulkDelete(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const result = await issueBulkService.delete(auth.userId, req.body);
  sendSuccess(res, { message: 'Bulk delete complete', data: result });
}

/** POST /api/issues/bulk/move */
export async function bulkMove(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const result = await issueBulkService.move(auth.userId, req.body);
  sendSuccess(res, { message: 'Bulk move complete', data: result });
}

/** POST /api/issues/bulk/duplicate */
export async function bulkDuplicate(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const result = await issueBulkService.duplicate(auth.userId, req.body);
  sendSuccess(res, { message: 'Bulk duplicate complete', data: result });
}
