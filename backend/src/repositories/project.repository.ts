import { Types, type UpdateQuery } from 'mongoose';

import type { ProjectLifecycleStatus } from '@/constants/project.constants';
import { ProjectModel, type IProject } from '@/models/project.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export type ProjectSort = 'recent_created' | 'recent_updated' | 'alphabetical';

/** Cap for the non-cursor sort modes below — see the "Project Sorting" note in docs/phase-4-projects.md. */
const BOUNDED_SORT_FETCH_LIMIT = 200;

interface ListProjectsFilter {
  workspaceId: Types.ObjectId;
  /** Restricts to exactly these project ids (used for `my`/`favorites`/`pinned` filters). */
  idsIn?: Types.ObjectId[];
  /** When set (and `idsIn` isn't), a project matches if its id is in this list OR its visibility is public/internal. */
  visibleOrMemberOf?: Types.ObjectId[];
  status?: ProjectLifecycleStatus;
  ownerId?: Types.ObjectId;
  search?: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFilterQuery(filter: ListProjectsFilter): Record<string, unknown> {
  const clauses: Record<string, unknown>[] = [{ workspaceId: filter.workspaceId }];

  if (filter.idsIn) {
    clauses.push({ _id: { $in: filter.idsIn } });
  } else if (filter.visibleOrMemberOf) {
    clauses.push({
      $or: [
        { _id: { $in: filter.visibleOrMemberOf } },
        { visibility: { $in: ['public', 'internal'] } },
      ],
    });
  }

  if (filter.status) {
    clauses.push({ status: filter.status });
  }
  if (filter.ownerId) {
    clauses.push({ ownerId: filter.ownerId });
  }
  if (filter.search) {
    const regex = new RegExp(escapeRegex(filter.search.trim()), 'i');
    clauses.push({ $or: [{ name: regex }, { key: regex }] });
  }

  return clauses.length === 1 ? clauses[0] : { $and: clauses };
}

export const projectRepository = {
  create(data: Partial<IProject>): Promise<IProject> {
    return ProjectModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IProject | null> {
    return ProjectModel.findById(id).exec();
  },

  /** Added in Phase 8 — bulk fetch, mirrors `issueRepository.findManyByIds`/`userRepository.findManyByIds`'s own convention for resolving a batch of ids into full docs in one query. */
  findManyByIds(ids: (Types.ObjectId | string)[]): Promise<IProject[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return ProjectModel.find({ _id: { $in: ids } }).exec();
  },

  findByWorkspaceAndKey(
    workspaceId: Types.ObjectId | string,
    key: string,
  ): Promise<IProject | null> {
    return ProjectModel.findOne({ workspaceId, key: key.toUpperCase() }).exec();
  },

  findByWorkspaceAndSlug(
    workspaceId: Types.ObjectId | string,
    slug: string,
  ): Promise<IProject | null> {
    return ProjectModel.findOne({ workspaceId, slug: slug.toLowerCase() }).exec();
  },

  /**
   * Added in Phase 8 — every project id visible to a user in one
   * workspace (their explicit memberships plus every `public`/`internal`
   * project), unpaginated. This is the same OR-visibility rule
   * `buildFilterQuery`'s `visibleOrMemberOf` branch already encodes for
   * the paginated Projects List, just returning bare ids for
   * `search.service.ts` to scope a cross-entity search query with —
   * search needs the FULL visible set up front, not one page at a time.
   */
  async listVisibleProjectIds(
    workspaceId: Types.ObjectId | string,
    memberProjectIds: Types.ObjectId[],
  ): Promise<Types.ObjectId[]> {
    const rows = await ProjectModel.find({
      workspaceId,
      $or: [{ _id: { $in: memberProjectIds } }, { visibility: { $in: ['public', 'internal'] } }],
    })
      .select('_id')
      .exec();
    return rows.map((row) => row._id);
  },

  /**
   * `recent_created` (the default) uses real cursor pagination on `_id`.
   * `alphabetical`/`recent_updated` fetch a single bounded window
   * (`BOUNDED_SORT_FETCH_LIMIT`) and return `nextCursor: null` — true
   * cursor-stable pagination on a non-creation-order field needs a
   * compound cursor this phase doesn't implement. Fine at realistic
   * per-workspace project counts; see docs/phase-4-projects.md.
   */
  async list(
    filter: ListProjectsFilter,
    cursor: string | undefined,
    limit: number,
    sort: ProjectSort,
  ): Promise<CursorPaginationResult<IProject>> {
    const query = buildFilterQuery(filter);

    if (sort === 'recent_created') {
      const rows = await ProjectModel.find({ ...query, ...spreadCursorMatch(query, cursor) })
        .sort({ _id: -1 })
        .limit(limit + 1)
        .exec();
      return paginateResults(rows, limit);
    }

    const sortSpec: Record<string, 1 | -1> =
      sort === 'alphabetical' ? { name: 1 } : { updatedAt: -1 };
    const rows = await ProjectModel.find(query)
      .sort(sortSpec)
      .limit(BOUNDED_SORT_FETCH_LIMIT)
      .exec();

    return { items: rows.slice(0, limit), nextCursor: null };
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IProject>): Promise<IProject | null> {
    return ProjectModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ProjectModel.deleteOne({ _id: id }).exec();
  },
};

/** `buildCursorMatch` returns an `_id` clause; merging it via `$and` keeps `query`'s own top-level `$and`/`$or` intact. */
function spreadCursorMatch(
  query: Record<string, unknown>,
  cursor: string | undefined,
): Record<string, unknown> {
  const cursorMatch = buildCursorMatch(cursor);
  if (Object.keys(cursorMatch).length === 0) {
    return {};
  }
  if ('$and' in query) {
    return { $and: [...(query.$and as unknown[]), cursorMatch] };
  }
  return cursorMatch;
}
