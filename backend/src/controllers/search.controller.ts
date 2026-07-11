import type { Request, Response } from 'express';

import { SEARCHABLE_ENTITY_TYPES } from '@/constants/search.constants';
import { searchService } from '@/services/search.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type { SearchIssuesQuery, SearchProjectsQuery, SearchQuery, SearchUsersQuery } from '@/validators/search.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** GET /api/search — the flexible, parameterized search (caller picks entity types + optional workspace scope). */
export async function search(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as unknown as SearchQuery;
  const data = await searchService.search(auth.userId, {
    query: query.q,
    entityTypes: query.entityTypes && query.entityTypes.length > 0 ? query.entityTypes : [...SEARCHABLE_ENTITY_TYPES],
    workspaceId: query.workspaceId,
    limitPerGroup: query.limit,
  });
  sendSuccess(res, { message: 'Search results fetched', data });
}

/** GET /api/search/global — fixed-shape convenience wrapper tuned for the Cmd/Ctrl+K command palette's instant results. */
export async function globalSearch(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const { q } = req.validatedQuery as unknown as { q: string };
  const data = await searchService.globalSearch(auth.userId, q);
  sendSuccess(res, { message: 'Global search results fetched', data });
}

/** GET /api/search/issues — Advanced Issue Search / Query Language. */
export async function searchIssues(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as unknown as SearchIssuesQuery;
  const data = await searchService.searchIssuesAdvanced(
    auth.userId,
    query.workspaceId,
    query.q,
    query.cursor,
    query.limit,
    query.projectId,
  );
  sendSuccess(res, { message: 'Issues searched', data });
}

/** GET /api/search/projects */
export async function searchProjects(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as unknown as SearchProjectsQuery;
  const data = await searchService.search(auth.userId, {
    query: query.q,
    entityTypes: ['project'],
    workspaceId: query.workspaceId,
    limitPerGroup: query.limit,
  });
  sendSuccess(res, { message: 'Projects searched', data: { items: data.projects ?? [] } });
}

/** GET /api/search/users — scoped to one workspace's members only, never a cross-workspace user search. */
export async function searchUsers(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as unknown as SearchUsersQuery;
  const data = await searchService.search(auth.userId, {
    query: query.q,
    entityTypes: ['user'],
    workspaceId: query.workspaceId,
    limitPerGroup: query.limit,
  });
  sendSuccess(res, { message: 'Users searched', data: { items: data.users ?? [] } });
}
