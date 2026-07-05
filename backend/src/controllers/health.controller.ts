import type { Request, Response } from 'express';

import { sendSuccess } from '@/utils/apiResponse.util';

/**
 * GET /api/health
 * Confirms the backend process is up and responding to requests.
 */
export async function getHealthStatus(_req: Request, res: Response): Promise<void> {
  sendSuccess(res, { message: 'Backend Running' });
}
