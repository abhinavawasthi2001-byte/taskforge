import type { Request, Response } from 'express';

import { activityRepository } from '@/repositories/activity.repository';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function listWorkspaceActivity(req: Request, res: Response): Promise<void> {
  const workspaceId = req.params.id as string;
  const items = await activityRepository.listForWorkspace(workspaceId);
  sendSuccess(res, { message: 'Workspace activities retrieved', data: { items } });
}

export async function listProjectActivity(req: Request, res: Response): Promise<void> {
  const projectId = req.params.id as string;
  const items = await activityRepository.listForProject(projectId);
  sendSuccess(res, { message: 'Project activities retrieved', data: { items } });
}

export async function listIssueActivity(req: Request, res: Response): Promise<void> {
  const issueId = req.params.id as string;
  const items = await activityRepository.listForIssue(issueId);
  sendSuccess(res, { message: 'Issue activities retrieved', data: { items } });
}
