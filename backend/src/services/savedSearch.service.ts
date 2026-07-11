import { Types } from 'mongoose';

import type { AdvancedIssueSearchResultDto, SavedSearchDto } from '@/interfaces/search.interface';
import { buildCompileContext } from '@/services/search.service';
import { favoriteRepository } from '@/repositories/favorite.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { pinnedItemRepository } from '@/repositories/pinnedItem.repository';
import { projectRepository } from '@/repositories/project.repository';
import { savedSearchRepository } from '@/repositories/savedSearch.repository';
import { userRepository } from '@/repositories/user.repository';
import { searchScopeService } from '@/services/searchScope.service';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { compileQuery } from '@/utils/queryLanguage/compiler.util';
import { parseQuery } from '@/utils/queryLanguage/parser.util';
import { QueryLanguageError } from '@/utils/queryLanguage/tokenizer.util';
import { toSavedSearchDto, toSearchIssueHitDto } from '@/utils/searchMapper.util';
import type {
  CreateSavedSearchInput,
  UpdateSavedSearchInput,
} from '@/validators/search.validators';

async function toDto(savedSearch: Awaited<ReturnType<typeof savedSearchRepository.findById>>): Promise<SavedSearchDto> {
  if (!savedSearch) throw new ApiError(404, 'Saved search not found');
  const [owner, favorite, pinned] = await Promise.all([
    userRepository.findById(savedSearch.userId),
    favoriteRepository.findOne(savedSearch.userId, 'savedSearch', savedSearch._id),
    pinnedItemRepository.findOne(savedSearch.userId, 'savedSearch', savedSearch._id),
  ]);
  if (!owner) throw new ApiError(500, 'Saved search owner could not be resolved');
  return toSavedSearchDto(savedSearch, owner, favorite !== null, pinned !== null);
}

/** Validates the query string PARSES before it's ever persisted — a broken saved search is worse than a rejected create/update, since it would silently fail every time it's opened. */
function assertQueryStringIsValid(queryString: string): void {
  try {
    parseQuery(queryString);
  } catch (error) {
    if (error instanceof QueryLanguageError) {
      throw new ApiError(422, `Invalid query: ${error.message}`);
    }
    throw error;
  }
}

export const savedSearchService = {
  async create(
    userId: string,
    workspaceId: string,
    input: CreateSavedSearchInput,
  ): Promise<SavedSearchDto> {
    assertQueryStringIsValid(input.queryString);
    const order = await savedSearchRepository.countMine(workspaceId, userId);

    const savedSearch = await savedSearchRepository.create({
      workspaceId: new Types.ObjectId(workspaceId),
      projectId: input.projectId ? new Types.ObjectId(input.projectId) : null,
      userId: new Types.ObjectId(userId),
      name: input.name,
      entityType: 'issue',
      queryString: input.queryString,
      visibility: input.visibility ?? 'private',
      order,
    });

    return toDto(savedSearch);
  },

  async list(
    workspaceId: string,
    userId: string,
  ): Promise<{ mine: SavedSearchDto[]; shared: SavedSearchDto[] }> {
    const [mineRows, sharedRows] = await Promise.all([
      savedSearchRepository.listMine(workspaceId, userId),
      savedSearchRepository.listSharedInWorkspace(workspaceId, userId),
    ]);
    const [mine, shared] = await Promise.all([
      Promise.all(mineRows.map((row) => toDto(row))),
      Promise.all(sharedRows.map((row) => toDto(row))),
    ]);
    return { mine, shared };
  },

  async update(id: string, userId: string, input: UpdateSavedSearchInput): Promise<SavedSearchDto> {
    const existing = await savedSearchRepository.findById(id);
    if (!existing) throw new ApiError(404, 'Saved search not found');
    if (existing.userId.toString() !== userId) {
      throw new ApiError(403, 'Only the owner can edit this saved search');
    }
    if (input.queryString) assertQueryStringIsValid(input.queryString);

    const update: Record<string, unknown> = { ...input };
    if (input.projectId !== undefined) {
      update.projectId = input.projectId ? new Types.ObjectId(input.projectId) : null;
    }

    const updated = await savedSearchRepository.updateById(id, update);
    return toDto(updated);
  },

  async remove(id: string, userId: string): Promise<void> {
    const existing = await savedSearchRepository.findById(id);
    if (!existing) throw new ApiError(404, 'Saved search not found');
    if (existing.userId.toString() !== userId) {
      throw new ApiError(403, 'Only the owner can delete this saved search');
    }
    await Promise.all([
      favoriteRepository.deleteAllForEntity('savedSearch', id),
      pinnedItemRepository.deleteAllForEntity('savedSearch', id),
    ]);
    await savedSearchRepository.deleteById(id);
  },

  async duplicate(id: string, userId: string, name?: string): Promise<SavedSearchDto> {
    const source = await savedSearchRepository.findById(id);
    if (!source) throw new ApiError(404, 'Saved search not found');
    const order = await savedSearchRepository.countMine(source.workspaceId.toString(), userId);

    const copy = await savedSearchRepository.create({
      workspaceId: source.workspaceId,
      projectId: source.projectId,
      userId: new Types.ObjectId(userId),
      name: name ?? `${source.name} (Copy)`,
      entityType: source.entityType,
      queryString: source.queryString,
      visibility: 'private',
      order,
    });

    return toDto(copy);
  },

  /** "Running" a saved search — parses/compiles/executes its stored `queryString` exactly like `POST /api/search/issues` does for a one-off query, scoped to the saved search's own `projectId` (or every project the requester can see in its workspace, if it's workspace-wide). */
  async execute(
    id: string,
    userId: string,
    cursor: string | undefined,
    rawLimit: number | undefined,
  ): Promise<AdvancedIssueSearchResultDto> {
    const savedSearch = await savedSearchRepository.findById(id);
    if (!savedSearch) throw new ApiError(404, 'Saved search not found');
    if (
      savedSearch.userId.toString() !== userId &&
      savedSearch.visibility !== 'workspace'
    ) {
      throw new ApiError(404, 'Saved search not found');
    }

    const limit = resolveLimit(rawLimit);
    const workspaceId = savedSearch.workspaceId.toString();
    const scopeProjectIds = savedSearch.projectId
      ? [savedSearch.projectId]
      : await searchScopeService.resolveVisibleProjectIds(userId, workspaceId);

    if (scopeProjectIds.length === 0) {
      return { items: [], nextCursor: null };
    }

    const parsed = parseQuery(savedSearch.queryString);
    const compileCtx = await buildCompileContext(userId, workspaceId, scopeProjectIds, parsed);
    const compiled = compileQuery(parsed, compileCtx);

    const { items, nextCursor } = await issueRepository.searchCompiled(
      scopeProjectIds,
      compiled.filter,
      compiled.sort,
      cursor,
      limit,
    );

    const projects = await projectRepository.findManyByIds(scopeProjectIds);
    const projectKeysById = new Map(projects.map((p) => [p._id.toString(), p.key]));

    return {
      items: items.map((issue) => toSearchIssueHitDto(issue, projectKeysById.get(issue.projectId.toString()) ?? '')),
      nextCursor,
    };
  },
};
