import { Types } from 'mongoose';

import type { SearchableEntityType } from '@/constants/search.constants';
import type {
  AdvancedIssueSearchResultDto,
  GlobalSearchResultDto,
} from '@/interfaces/search.interface';
import { issueRepository } from '@/repositories/issue.repository';
import { projectLabelRepository } from '@/repositories/projectLabel.repository';
import { projectPriorityRepository } from '@/repositories/projectPriority.repository';
import { projectRepository } from '@/repositories/project.repository';
import { projectStatusRepository } from '@/repositories/projectStatus.repository';
import { recentSearchRepository } from '@/repositories/recentSearch.repository';
import { searchRepository } from '@/repositories/search.repository';
import { sprintRepository } from '@/repositories/sprint.repository';
import { userRepository } from '@/repositories/user.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { searchScopeService } from '@/services/searchScope.service';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { compileQuery, collectLookupValues, type QueryCompileContext } from '@/utils/queryLanguage/compiler.util';
import { parseQuery } from '@/utils/queryLanguage/parser.util';
import { QueryLanguageError } from '@/utils/queryLanguage/tokenizer.util';
import {
  toSearchBoardHitDto,
  toSearchCommentHitDto,
  toSearchIssueHitDto,
  toSearchProjectHitDto,
  toSearchReleaseHitDto,
  toSearchSprintHitDto,
  toSearchUserHitDto,
  toSearchWorkspaceHitDto,
} from '@/utils/searchMapper.util';

const DEFAULT_GROUP_LIMIT = 8;
const GLOBAL_SEARCH_GROUP_LIMIT = 5;
const MIN_QUERY_LENGTH = 2;

export interface SearchParams {
  query: string;
  entityTypes: SearchableEntityType[];
  /** Scopes the search to one workspace; omitted means "every workspace I belong to" (Global Search's default). */
  workspaceId?: string;
  limitPerGroup?: number;
}

async function resolveScope(
  userId: string,
  workspaceId: string | undefined,
): Promise<{ workspaceIds: Types.ObjectId[]; projectIds: Types.ObjectId[] }> {
  if (workspaceId) {
    const projectIds = await searchScopeService.resolveVisibleProjectIds(userId, workspaceId);
    return { workspaceIds: [new Types.ObjectId(workspaceId)], projectIds };
  }
  return searchScopeService.resolveVisibleProjectIdsAcrossWorkspaces(userId);
}

/** Resolves every project's `key` in one bulk fetch, for hydrating issue hits with `projectKey` without an N+1. */
async function resolveProjectKeys(projectIds: Types.ObjectId[]): Promise<Map<string, string>> {
  const projects = await projectRepository.findManyByIds(projectIds);
  return new Map(projects.map((p) => [p._id.toString(), p.key]));
}

export const searchService = {
  /**
   * The flexible endpoint (`GET /api/search`) — caller chooses which
   * entity-type groups to populate and (optionally) narrows to one
   * workspace. `GET /api/search/global` is a thin, fixed-shape wrapper
   * over this same function (every entity type, a small limit tuned for
   * the Cmd/Ctrl+K palette's instant-results UX) — see `search.controller.ts`.
   */
  async search(userId: string, params: SearchParams): Promise<GlobalSearchResultDto> {
    const term = params.query.trim();
    if (term.length < MIN_QUERY_LENGTH) {
      return { query: term };
    }

    const { workspaceIds, projectIds } = await resolveScope(userId, params.workspaceId);
    const limit = resolveLimit(params.limitPerGroup ?? DEFAULT_GROUP_LIMIT);
    const types = new Set(params.entityTypes);
    const result: GlobalSearchResultDto = { query: term };

    const tasks: Promise<void>[] = [];

    if (types.has('workspace')) {
      tasks.push(
        searchRepository
          .searchWorkspaces(workspaceIds, term, limit)
          .then((rows) => {
            result.workspaces = rows.map(toSearchWorkspaceHitDto);
          }),
      );
    }
    if (types.has('project')) {
      tasks.push(
        searchRepository
          .searchProjects(projectIds, term, limit)
          .then((rows) => {
            result.projects = rows.map(toSearchProjectHitDto);
          }),
      );
    }
    if (types.has('board')) {
      tasks.push(
        searchRepository
          .searchBoards(projectIds, term, limit)
          .then((rows) => {
            result.boards = rows.map(toSearchBoardHitDto);
          }),
      );
    }
    if (types.has('sprint')) {
      tasks.push(
        searchRepository
          .searchSprints(projectIds, term, limit)
          .then((rows) => {
            result.sprints = rows.map(toSearchSprintHitDto);
          }),
      );
    }
    if (types.has('release')) {
      tasks.push(
        searchRepository
          .searchReleases(projectIds, term, limit)
          .then((rows) => {
            result.releases = rows.map(toSearchReleaseHitDto);
          }),
      );
    }
    if (types.has('issue')) {
      tasks.push(
        (async () => {
          const [issues, projectKeysById] = await Promise.all([
            searchRepository.searchIssues(projectIds, term, limit),
            resolveProjectKeys(projectIds),
          ]);
          result.issues = issues.map((issue) =>
            toSearchIssueHitDto(issue, projectKeysById.get(issue.projectId.toString()) ?? ''),
          );
        })(),
      );
    }
    if (types.has('comment')) {
      tasks.push(
        (async () => {
          const hits = await searchRepository.searchComments(projectIds, term, limit);
          const authors = await userRepository.findManyByIds(hits.map((h) => h.authorId.toString()));
          const authorsById = new Map(authors.map((a) => [a._id.toString(), a]));
          result.comments = hits.map((hit) =>
            toSearchCommentHitDto(hit, term, authorsById.get(hit.authorId.toString()) ?? null),
          );
        })(),
      );
    }
    if (types.has('user')) {
      tasks.push(
        (async () => {
          // Users are workspace-scoped ONLY — never a cross-workspace enumeration (see search.repository.ts's doc comment).
          const usersPerWorkspace = await Promise.all(
            workspaceIds.map(async (workspaceId) => {
              const members = await workspaceMemberRepository.listAllForWorkspaceWithUsers(workspaceId);
              return members.map((m) => m.user._id);
            }),
          );
          const allUserIds = [...new Set(usersPerWorkspace.flat().map((id) => id.toString()))].map(
            (id) => new Types.ObjectId(id),
          );
          const rows = await searchRepository.searchUsers(allUserIds, term, limit);
          result.users = rows.map(toSearchUserHitDto);
        })(),
      );
    }

    await Promise.all(tasks);

    await recentSearchRepository.record(
      userId,
      workspaceIds[0] ?? new Types.ObjectId(),
      params.workspaceId ? 'search' : 'global',
      term,
    );

    return result;
  },

  /** `GET /api/search/global` — every entity type, small fixed limit, tuned for the command palette's instant-results UX. */
  async globalSearch(userId: string, query: string): Promise<GlobalSearchResultDto> {
    return this.search(userId, {
      query,
      entityTypes: ['workspace', 'project', 'issue', 'board', 'sprint', 'release', 'user', 'comment'],
      limitPerGroup: GLOBAL_SEARCH_GROUP_LIMIT,
    });
  },

  /**
   * `GET /api/search/issues` — the Advanced Issue Search / Query Language
   * endpoint. Parses `queryString`, resolves every name-based token
   * (`status`, `priority`, `label`, `sprint`, `epic`, `project`,
   * `assignee`/`reporter`) to ids scoped to the requester's VISIBLE
   * projects only, compiles to a Mongo filter, and runs it directly
   * against `Issue` — a separate path from `issueRepository.list()`
   * (Phase 5's fixed-filter-field list), which is untouched.
   */
  async searchIssuesAdvanced(
    userId: string,
    workspaceId: string,
    queryString: string,
    cursor: string | undefined,
    rawLimit: number | undefined,
    projectId?: string,
  ): Promise<AdvancedIssueSearchResultDto> {
    const limit = resolveLimit(rawLimit);
    const scopeProjectIds = projectId
      ? [new Types.ObjectId(projectId)]
      : await searchScopeService.resolveVisibleProjectIds(userId, workspaceId);

    if (scopeProjectIds.length === 0) {
      return { items: [], nextCursor: null };
    }

    let parsed;
    try {
      parsed = parseQuery(queryString);
    } catch (error) {
      if (error instanceof QueryLanguageError) {
        throw new ApiError(422, `Invalid query: ${error.message}`);
      }
      throw error;
    }

    const compileCtx = await buildCompileContext(userId, workspaceId, scopeProjectIds, parsed);
    let compiled;
    try {
      compiled = compileQuery(parsed, compileCtx);
    } catch (error) {
      if (error instanceof QueryLanguageError) {
        throw new ApiError(422, `Invalid query: ${error.message}`);
      }
      throw error;
    }

    const { items, nextCursor } = await issueRepository.searchCompiled(
      scopeProjectIds,
      compiled.filter,
      compiled.sort,
      cursor,
      limit,
    );

    const projectKeysById = await resolveProjectKeys(scopeProjectIds);
    await recentSearchRepository.record(userId, new Types.ObjectId(workspaceId), 'issue', queryString);

    return {
      items: items.map((issue) => toSearchIssueHitDto(issue, projectKeysById.get(issue.projectId.toString()) ?? '')),
      nextCursor,
    };
  },
};

/** Batch-resolves every name-based token the parsed query references into id maps, scoped to `scopeProjectIds` — exported so `savedSearch.service.ts` can re-run a saved query's `queryString` through the exact same resolution when "executing" a saved view. */
export async function buildCompileContext(
  userId: string,
  workspaceId: string,
  scopeProjectIds: Types.ObjectId[],
  parsed: ReturnType<typeof parseQuery>,
): Promise<QueryCompileContext> {
  const lookups = collectLookupValues(parsed);

  const [statuses, priorities, labels, sprints, epics, projects, members] = await Promise.all([
    lookups.statuses.size > 0 ? projectStatusRepository.listForProjects(scopeProjectIds) : [],
    lookups.priorities.size > 0 ? projectPriorityRepository.listForProjects(scopeProjectIds) : [],
    lookups.labels.size > 0 ? projectLabelRepository.listForProjects(scopeProjectIds) : [],
    lookups.sprints.size > 0 ? sprintRepository.listForProjects(scopeProjectIds) : [],
    lookups.epics.size > 0 ? issueRepository.listEpicsForProjects(scopeProjectIds) : [],
    lookups.projects.size > 0 ? projectRepository.findManyByIds(scopeProjectIds) : [],
    lookups.users.size > 0 ? workspaceMemberRepository.listAllForWorkspaceWithUsers(workspaceId) : [],
  ]);

  const groupByName = <T>(
    rows: T[],
    getName: (row: T) => string,
    getId: (row: T) => Types.ObjectId,
  ): Map<string, Types.ObjectId[]> => {
    const map = new Map<string, Types.ObjectId[]>();
    for (const row of rows) {
      const key = getName(row).toLowerCase();
      const existing = map.get(key) ?? [];
      existing.push(getId(row));
      map.set(key, existing);
    }
    return map;
  };

  /** Merges two grouped-by-name maps into one — used so `project = "Website"` matches by NAME and `project = WEB` matches by KEY through the same lookup map. */
  const mergeNameMaps = (
    a: Map<string, Types.ObjectId[]>,
    b: Map<string, Types.ObjectId[]>,
  ): Map<string, Types.ObjectId[]> => {
    const merged = new Map(a);
    for (const [key, ids] of b) {
      merged.set(key, [...(merged.get(key) ?? []), ...ids]);
    }
    return merged;
  };

  const sprintIdsByName = groupByName(sprints, (s) => s.name, (s) => s._id);
  if (lookups.sprints.has('current')) {
    sprintIdsByName.set(
      'current',
      sprints.filter((s) => s.status === 'active').map((s) => s._id),
    );
  }

  const userIdsByName = new Map<string, Types.ObjectId[]>();
  for (const member of members) {
    const fullName = `${member.user.firstName} ${member.user.lastName}`.toLowerCase();
    const email = member.user.email.toLowerCase();
    for (const key of [fullName, email]) {
      const existing = userIdsByName.get(key) ?? [];
      existing.push(member.user._id);
      userIdsByName.set(key, existing);
    }
  }

  return {
    currentUserId: new Types.ObjectId(userId),
    now: new Date(),
    statusIdsByName: groupByName(statuses, (s) => s.name, (s) => s._id),
    priorityIdsByName: groupByName(priorities, (p) => p.name, (p) => p._id),
    labelIdsByName: groupByName(labels, (l) => l.name, (l) => l._id),
    sprintIdsByName,
    epicIdsByTitle: groupByName(epics, (e) => e.title, (e) => e._id),
    projectIdsByName: mergeNameMaps(
      groupByName(projects, (p) => p.name, (p) => p._id),
      groupByName(projects, (p) => p.key, (p) => p._id),
    ),
    userIdsByName,
  };
}
