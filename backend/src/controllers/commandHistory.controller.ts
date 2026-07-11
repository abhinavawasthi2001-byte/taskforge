import type { Request, Response } from 'express';

import { commandPaletteService } from '@/services/commandPalette.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type { ListCommandHistoryQuery, RecordCommandInput } from '@/validators/search.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** POST /api/search/commands — logs a Command Palette action execution; not in the spec's literal endpoint list, added because "Recent Pages"/"Recently Viewed" in the palette's own spec section needs something to log against (see `CommandHistory`'s doc comment). */
export async function recordCommand(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const input = req.body as RecordCommandInput;
  await commandPaletteService.recordExecution(auth.userId, input.workspaceId, input.commandId, input.label);
  sendSuccess(res, { statusCode: 201, message: 'Command recorded' });
}

/** GET /api/search/commands */
export async function listRecentCommands(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const { limit } = req.validatedQuery as ListCommandHistoryQuery;
  const items = await commandPaletteService.listRecent(auth.userId, limit);
  sendSuccess(res, { message: 'Recent commands fetched', data: { items } });
}
