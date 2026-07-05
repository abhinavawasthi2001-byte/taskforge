import type { Request, Response } from 'express';

import { projectTemplateService } from '@/services/projectTemplate.service';
import { sendSuccess } from '@/utils/apiResponse.util';

/** GET /api/project-templates */
export async function listProjectTemplates(_req: Request, res: Response): Promise<void> {
  const templates = await projectTemplateService.list();
  sendSuccess(res, { message: 'Templates fetched', data: { templates } });
}
