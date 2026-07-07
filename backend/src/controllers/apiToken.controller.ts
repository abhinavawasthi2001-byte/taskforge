import type { Request, Response } from 'express';

import { apiTokenService } from '@/services/apiToken.service';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function generateToken(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { name, scopes, ttlDays } = req.body;

  const result = await apiTokenService.generateToken(userId, name, scopes, ttlDays);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Personal access token generated',
    data: {
      token: result.token,
      record: result.record,
    },
  });
}

export async function listTokens(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const tokens = await apiTokenService.listTokens(userId);
  sendSuccess(res, { message: 'Personal access tokens retrieved', data: { items: tokens } });
}

export async function revokeToken(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await apiTokenService.revokeToken(id);
  sendSuccess(res, { message: 'Token revoked successfully' });
}
