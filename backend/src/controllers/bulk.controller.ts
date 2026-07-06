import type { Request, Response } from 'express';

import { bulkService } from '@/services/bulk.service';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function bulkUpdateIssues(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const { issueIds, action, value } = req.body as {
    issueIds: string[];
    action: 'status' | 'assignee' | 'priority' | 'labels' | 'sprint' | 'archive' | 'delete' | 'watch';
    value: any;
  };

  await bulkService.bulkUpdate(issueIds, action, value, actorId);

  sendSuccess(res, { message: 'Bulk issues update completed successfully' });
}
