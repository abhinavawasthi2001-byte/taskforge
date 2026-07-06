import type { Request, Response } from 'express';

import { sprintService } from '@/services/sprint.service';
import { velocityService } from '@/services/velocity.service';
import { analyticsService } from '@/services/analytics.service';
import { sprintRepository } from '@/repositories/sprint.repository';
import { sprintIssueRepository } from '@/repositories/sprintIssue.repository';
import { sprintStandupRepository } from '@/repositories/sprintStandup.repository';
import { IssueModel } from '@/models/issue.model';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

// ── Sprint CRUD ───────────────────────────────────────────────────────────────

export async function createSprint(req: Request, res: Response): Promise<void> {
  const body = req.body;
  const sprint = await sprintService.createSprint(body);
  sendSuccess(res, { statusCode: 201, message: 'Sprint created', data: { sprint } });
}

export async function listSprints(req: Request, res: Response): Promise<void> {
  const { projectId } = req.query as { projectId: string };
  if (!projectId) throw new ApiError(422, 'projectId query param is required');

  const sprints = await sprintRepository.findByProject(projectId);
  sendSuccess(res, { message: 'Sprints retrieved', data: { items: sprints } });
}

export async function getSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const sprint = await sprintService.getSprint(sprintId);
  sendSuccess(res, { message: 'Sprint retrieved', data: { sprint } });
}

export async function updateSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const sprint = await sprintService.updateSprint(sprintId, req.body);
  sendSuccess(res, { message: 'Sprint updated', data: { sprint } });
}

export async function deleteSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  await sprintService.deleteSprint(sprintId);
  sendSuccess(res, { message: 'Sprint deleted' });
}

// ── Sprint Lifecycle actions ───────────────────────────────────────────────

export async function startSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const sprint = await sprintService.startSprint(sprintId);
  sendSuccess(res, { message: 'Sprint active now', data: { sprint } });
}

export async function completeSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const { incompleteTargetSprintId } = req.body as { incompleteTargetSprintId?: string | null };

  const sprint = await sprintService.completeSprint(sprintId, incompleteTargetSprintId);
  sendSuccess(res, { message: 'Sprint completed', data: { sprint } });
}

export async function reopenSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const sprint = await sprintService.reopenSprint(sprintId);
  sendSuccess(res, { message: 'Sprint reopened', data: { sprint } });
}

export async function cancelSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const sprint = await sprintService.cancelSprint(sprintId);
  sendSuccess(res, { message: 'Sprint cancelled', data: { sprint } });
}

// ── Issue mapping actions ─────────────────────────────────────────────────────

export async function addIssuesToSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const { issueIds } = req.body as { issueIds: string[] };

  // Update Issues with the sprintId
  await IssueModel.updateMany({ _id: { $in: issueIds } }, { $set: { sprintId } }).exec();

  const sprint = await sprintRepository.findById(sprintId);
  const isMidSprint = sprint?.status === 'active';

  // Log in SprintIssue history mapper
  await Promise.all(
    issueIds.map(async (issueId) => {
      const issue = await IssueModel.findById(issueId).exec();
      await sprintIssueRepository.addIssueToSprint({
        sprintId,
        issueId,
        initialPoints: issue?.storyPoints,
        addedMidSprint: isMidSprint,
      });
    }),
  );

  sendSuccess(res, { message: 'Issues added to sprint' });
}

export async function removeIssueFromSprint(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const issueId = req.params.issueId as string;

  await IssueModel.updateOne({ _id: issueId }, { $set: { sprintId: null } }).exec();

  const sprint = await sprintRepository.findById(sprintId);
  const isMidSprint = sprint?.status === 'active';

  await sprintIssueRepository.removeIssueFromSprint(sprintId, issueId, isMidSprint);

  sendSuccess(res, { message: 'Issue removed from sprint' });
}

// ── Sprint Analytics Dashboard ────────────────────────────────────────────────

export async function getSprintDashboard(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;

  const sprint = await sprintRepository.findById(sprintId);
  if (!sprint) throw new ApiError(404, 'Sprint not found');

  const issues = await IssueModel.find({ sprintId, isArchived: false }).populate('statusId').exec();

  let totalPoints = 0;
  let completedPoints = 0;
  let blockedCount = 0;

  issues.forEach((issue) => {
    const pts = issue.storyPoints ?? 0;
    totalPoints += pts;

    const status = issue.statusId as any;
    if (status) {
      if (status.category === 'done') {
        completedPoints += pts;
      } else if (status.category === 'blocked') {
        blockedCount++;
      }
    }
  });

  const progressPercentage = totalPoints > 0 ? (completedPoints / totalPoints) * 100 : 0;

  sendSuccess(res, {
    message: 'Sprint dashboard retrieved',
    data: {
      sprint,
      statistics: {
        totalIssues: issues.length,
        totalPoints,
        completedPoints,
        blockedCount,
        progressPercentage: parseFloat(progressPercentage.toFixed(1)),
        capacityUtilization: sprint.capacityPoints > 0
          ? parseFloat(((totalPoints / sprint.capacityPoints) * 100).toFixed(1))
          : 0,
      },
    },
  });
}

// ── Analytics charts ──────────────────────────────────────────────────────────

export async function getBurndown(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const result = await analyticsService.getBurndownData(sprintId);
  sendSuccess(res, { message: 'Burndown retrieved', data: result });
}

export async function getBurnup(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const result = await analyticsService.getBurnupData(sprintId);
  sendSuccess(res, { message: 'Burnup retrieved', data: result });
}

export async function getVelocity(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const sprint = await sprintRepository.findById(sprintId);
  if (!sprint) throw new ApiError(404, 'Sprint not found');

  const stats = await velocityService.getProjectVelocityStats(sprint.projectId.toString());
  sendSuccess(res, { message: 'Velocity stats retrieved', data: stats });
}

// ── Daily Standups ────────────────────────────────────────────────────────────

export async function getStandups(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const { date } = req.query as { date?: string };
  const standupDate = date ? new Date(date) : new Date();

  const standups = await sprintStandupRepository.findBySprintAndDate(sprintId, standupDate);
  sendSuccess(res, { message: 'Standups retrieved', data: { items: standups } });
}

export async function saveStandup(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const userId = req.auth!.userId;
  const { yesterday, today, blockers, date } = req.body;

  const standup = await sprintStandupRepository.saveUpdate({
    sprintId,
    userId,
    yesterday,
    today,
    blockers,
    date: new Date(date),
  });

  sendSuccess(res, { message: 'Standup saved', data: { standup } });
}
