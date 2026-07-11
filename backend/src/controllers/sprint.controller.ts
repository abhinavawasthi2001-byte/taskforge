import type { Request, Response } from 'express';

import { sprintService } from '@/services/sprint.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

function requireSprint(req: Request): NonNullable<Request['sprint']> {
  if (!req.sprint) throw new ApiError(500, 'Route is missing requireSprintAccess middleware');
  return req.sprint;
}

function requireBoard(req: Request): NonNullable<Request['board']> {
  if (!req.board) throw new ApiError(500, 'Route is missing board access middleware');
  return req.board;
}

// ── Sprints ──────────────────────────────────────────────────────────────

/** POST /api/sprints */
export async function createSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = await sprintService.create(auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Sprint created', data: { sprint } });
}

/** GET /api/sprints */
export async function listSprints(req: Request, res: Response): Promise<void> {
  const board = requireBoard(req);
  const items = await sprintService.list(board.id, req.validatedQuery as never);
  sendSuccess(res, { message: 'Sprints fetched', data: { items } });
}

/** GET /api/sprints/:id */
export async function getSprint(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const dto = await sprintService.getById(sprint.id);
  sendSuccess(res, { message: 'Sprint fetched', data: { sprint: dto } });
}

/** PATCH /api/sprints/:id */
export async function updateSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const dto = await sprintService.update(sprint.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Sprint updated', data: { sprint: dto } });
}

/** DELETE /api/sprints/:id */
export async function deleteSprint(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  await sprintService.remove(sprint.id);
  sendSuccess(res, { message: 'Sprint deleted' });
}

/** POST /api/sprints/:id/archive */
export async function archiveSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  await sprintService.archive(sprint.id, auth.userId);
  sendSuccess(res, { message: 'Sprint archived' });
}

/** POST /api/sprints/:id/restore */
export async function restoreSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  await sprintService.restore(sprint.id, auth.userId);
  sendSuccess(res, { message: 'Sprint restored' });
}

/** POST /api/sprints/:id/duplicate */
export async function duplicateSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const dto = await sprintService.duplicate(sprint.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Sprint duplicated', data: { sprint: dto } });
}

/** POST /api/sprints/:id/start */
export async function startSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const dto = await sprintService.start(sprint.id, auth.userId);
  sendSuccess(res, { message: 'Sprint started', data: { sprint: dto } });
}

/** POST /api/sprints/:id/complete */
export async function completeSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const dto = await sprintService.complete(sprint.id, auth.userId);
  sendSuccess(res, { message: 'Sprint completed', data: { sprint: dto } });
}

/** POST /api/sprints/:id/reopen */
export async function reopenSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const dto = await sprintService.reopen(sprint.id, auth.userId);
  sendSuccess(res, { message: 'Sprint reopened', data: { sprint: dto } });
}

/** POST /api/sprints/:id/cancel */
export async function cancelSprint(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const dto = await sprintService.cancel(sprint.id, auth.userId);
  sendSuccess(res, { message: 'Sprint cancelled', data: { sprint: dto } });
}

// ── Planning ─────────────────────────────────────────────────────────────

/** GET /api/sprints/:id/planning */
export async function getPlanningData(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const data = await sprintService.getPlanningData(sprint.id);
  sendSuccess(res, { message: 'Planning data fetched', data });
}

/** POST /api/sprints/:id/issues */
export async function addSprintIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  await sprintService.addIssue(sprint.id, auth.userId, (req.body as { issueId: string }).issueId);
  sendSuccess(res, { statusCode: 201, message: 'Issue added to sprint' });
}

/** DELETE /api/sprints/:id/issues/:issueId */
export async function removeSprintIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  await sprintService.removeIssue(sprint.id, auth.userId, req.params.issueId as string);
  sendSuccess(res, { message: 'Issue removed from sprint' });
}

// ── Dashboard / analytics ──────────────────────────────────────────────

/** GET /api/sprints/:id/dashboard */
export async function getSprintDashboard(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const data = await sprintService.getDashboard(sprint.id);
  sendSuccess(res, { message: 'Sprint dashboard fetched', data });
}

/** GET /api/sprints/:id/burndown */
export async function getBurndown(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const data = await sprintService.getBurndown(sprint.id);
  sendSuccess(res, { message: 'Burndown fetched', data });
}

/** GET /api/sprints/:id/burnup */
export async function getBurnup(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const data = await sprintService.getBurnup(sprint.id);
  sendSuccess(res, { message: 'Burnup fetched', data });
}

/** GET /api/sprints/:id/velocity */
export async function getVelocity(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const velocity = await sprintService.getVelocity(sprint.id);
  sendSuccess(res, { message: 'Velocity fetched', data: { velocity } });
}

/** GET /api/sprints/:id/activity */
export async function getSprintActivity(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const limit = (req.validatedQuery as { limit?: number } | undefined)?.limit ?? 20;
  const items = await sprintService.getActivity(sprint.id, limit);
  sendSuccess(res, { message: 'Sprint activity fetched', data: { items } });
}

// ── Goals ──────────────────────────────────────────────────────────────

/** GET /api/sprints/:id/goals */
export async function listSprintGoals(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const items = await sprintService.listGoals(sprint.id);
  sendSuccess(res, { message: 'Goals fetched', data: { items } });
}

/** POST /api/sprints/:id/goals */
export async function createSprintGoal(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const goal = await sprintService.createGoal(sprint.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Goal created', data: { goal } });
}

/** PATCH /api/sprint-goals/:id */
export async function updateSprintGoal(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const goal = await sprintService.updateGoal(req.params.id as string, auth.userId, req.body);
  sendSuccess(res, { message: 'Goal updated', data: { goal } });
}

/** DELETE /api/sprint-goals/:id */
export async function deleteSprintGoal(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await sprintService.deleteGoal(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Goal deleted' });
}

// ── Retrospective ────────────────────────────────────────────────────────

/** GET /api/sprints/:id/retrospective */
export async function getRetrospective(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const retrospective = await sprintService.getOrCreateRetrospective(sprint.id, auth.userId, auth.userId);
  sendSuccess(res, { message: 'Retrospective fetched', data: { retrospective } });
}

/** PATCH /api/sprints/:id/retrospective */
export async function updateRetrospective(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const retrospective = await sprintService.setRetrospectiveAnonymous(
    sprint.id,
    auth.userId,
    (req.body as { isAnonymous: boolean }).isAnonymous,
  );
  sendSuccess(res, { message: 'Retrospective updated', data: { retrospective } });
}

/** POST /api/sprints/:id/retrospective/items */
export async function addRetrospectiveItem(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const retrospective = await sprintService.addRetrospectiveItem(sprint.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Retrospective item added', data: { retrospective } });
}

/** DELETE /api/sprints/:id/retrospective/items/:itemId */
export async function removeRetrospectiveItem(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const retrospective = await sprintService.removeRetrospectiveItem(
    sprint.id,
    req.params.itemId as string,
    auth.userId,
  );
  sendSuccess(res, { message: 'Retrospective item removed', data: { retrospective } });
}

/** PATCH /api/sprints/:id/retrospective/items/:itemId/action-done */
export async function setRetrospectiveItemActionDone(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const retrospective = await sprintService.setRetrospectiveItemActionDone(
    sprint.id,
    req.params.itemId as string,
    auth.userId,
    (req.body as { isActionDone: boolean }).isActionDone,
  );
  sendSuccess(res, { message: 'Action item updated', data: { retrospective } });
}

/** POST /api/sprints/:id/retrospective/items/:itemId/vote */
export async function toggleRetrospectiveVote(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const retrospective = await sprintService.toggleRetrospectiveVote(
    sprint.id,
    req.params.itemId as string,
    auth.userId,
  );
  sendSuccess(res, { message: 'Vote toggled', data: { retrospective } });
}

// ── Standups ─────────────────────────────────────────────────────────────

/** GET /api/sprints/:id/standups */
export async function listStandups(req: Request, res: Response): Promise<void> {
  const sprint = requireSprint(req);
  const date = (req.validatedQuery as { date?: string } | undefined)?.date;
  const items = await sprintService.listStandups(sprint.id, date);
  sendSuccess(res, { message: 'Standups fetched', data: { items } });
}

/** POST /api/sprints/:id/standups */
export async function upsertStandup(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const standup = await sprintService.upsertStandup(sprint.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Standup saved', data: { standup } });
}

/** GET /api/sprints/:id/standups/suggest */
export async function suggestStandup(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sprint = requireSprint(req);
  const suggestion = await sprintService.suggestStandup(sprint.id, auth.userId);
  sendSuccess(res, { message: 'Standup suggestion generated', data: { suggestion } });
}
