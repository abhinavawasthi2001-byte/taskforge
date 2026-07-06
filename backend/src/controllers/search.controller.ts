import type { Request, Response } from 'express';

import { searchService } from '@/services/search.service';
import { queryParserService } from '@/services/queryParser.service';
import { savedSearchRepository } from '@/repositories/savedSearch.repository';
import { recentSearchRepository } from '@/repositories/recentSearch.repository';
import { favoriteRepository } from '@/repositories/favorite.repository';
import { pinnedItemRepository } from '@/repositories/pinnedItem.repository';
import { recentItemRepository } from '@/repositories/recentItem.repository';
import { IssueModel } from '@/models/issue.model';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

// ── Global Search ─────────────────────────────────────────────────────────────

export async function globalSearch(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId, query } = req.query as { workspaceId: string; query: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const results = await searchService.globalSearch(userId, workspaceId, query || '');

  // Log in recent searches if query is provided
  if (query && query.trim()) {
    await recentSearchRepository.saveSearchLog(userId, workspaceId, query);
  }

  sendSuccess(res, { message: 'Search results retrieved', data: results });
}

// ── Advanced Issues Search ───────────────────────────────────────────────────

export async function searchIssues(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { projectId, query } = req.query as { projectId: string; query: string };

  if (!projectId) throw new ApiError(422, 'projectId query param is required');

  // Parse expression string using compiler parser service
  const { filter, sort } = await queryParserService.parseQuery(query || '', {
    userId,
    projectId,
  });

  const issues = await IssueModel.find(filter)
    .sort(sort as any)
    .populate('statusId', 'name color')
    .populate('assigneeId', 'firstName lastName avatarUrl')
    .populate('priorityId', 'name color')
    .exec();

  sendSuccess(res, { message: 'Issues matched', data: { items: issues } });
}

// ── Saved Search CRUD ─────────────────────────────────────────────────────────

export async function createSavedSearch(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const body = req.body;

  const savedSearch = await savedSearchRepository.create({
    userId: userId as any,
    ...body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Saved view created', data: { savedSearch } });
}

export async function listSavedSearches(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.query as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const items = await savedSearchRepository.findList(userId, workspaceId);
  sendSuccess(res, { message: 'Saved views retrieved', data: { items } });
}

export async function updateSavedSearch(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const savedSearch = await savedSearchRepository.updateById(id, { $set: req.body });
  sendSuccess(res, { message: 'Saved view updated', data: { savedSearch } });
}

export async function deleteSavedSearch(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await savedSearchRepository.deleteById(id);
  sendSuccess(res, { message: 'Saved view deleted' });
}

// ── Recent Search ─────────────────────────────────────────────────────────────

export async function listRecentSearches(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.query as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const items = await recentSearchRepository.findList(userId, workspaceId);
  sendSuccess(res, { message: 'Recent searches retrieved', data: { items } });
}

// ── Bookmarks & Pins ─────────────────────────────────────────────────────────

export async function listFavorites(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.query as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const items = await favoriteRepository.findList(userId, workspaceId);
  sendSuccess(res, { message: 'Favorites retrieved', data: { items } });
}

export async function addFavorite(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const body = req.body;

  const favorite = await favoriteRepository.addFavorite({
    userId,
    ...body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Added to favorites', data: { favorite } });
}

export async function removeFavorite(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const targetId = req.params.id as string;
  const { targetType } = req.query as { targetType: string };

  if (!targetType) throw new ApiError(422, 'targetType query param is required');

  await favoriteRepository.removeFavorite(userId, targetType, targetId);
  sendSuccess(res, { message: 'Removed from favorites' });
}

export async function listPinned(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.query as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const items = await pinnedItemRepository.findList(userId, workspaceId);
  sendSuccess(res, { message: 'Pinned items retrieved', data: { items } });
}

export async function pinItem(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const body = req.body;

  const pinned = await pinnedItemRepository.pinItem({
    userId,
    ...body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Pinned item', data: { pinned } });
}

export async function unpinItem(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const targetId = req.params.id as string;
  const { targetType } = req.query as { targetType: string };

  if (!targetType) throw new ApiError(422, 'targetType query param is required');

  await pinnedItemRepository.unpinItem(userId, targetType, targetId);
  sendSuccess(res, { message: 'Unpinned item' });
}

// ── Recent Viewed Items ───────────────────────────────────────────────────────

export async function listRecentViews(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.query as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const items = await recentItemRepository.findList(userId, workspaceId);
  sendSuccess(res, { message: 'Recent viewed items retrieved', data: { items } });
}

export async function logView(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId, targetType, targetId } = req.body;

  const logged = await recentItemRepository.logView({
    userId,
    workspaceId,
    targetType,
    targetId,
  });

  sendSuccess(res, { message: 'Logged view entry', data: { item: logged } });
}
