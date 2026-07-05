import type { Types } from 'mongoose';

export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

export interface CursorPaginationResult<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * Cursor pagination keyed on `_id`, sorted newest-first. Mongo ObjectIds
 * are monotonically increasing (they embed a timestamp), so `_id` alone
 * is a stable, index-friendly cursor — no separate `createdAt` index or
 * skip/offset math needed.
 *
 * Usage: `Model.find({ ...filter, ...buildCursorMatch(cursor) }).sort({ _id: -1 }).limit(limit + 1)`,
 * then pass the results through `paginateResults`.
 */
export function resolveLimit(requested?: number): number {
  if (!requested || requested <= 0) {
    return DEFAULT_PAGE_LIMIT;
  }
  return Math.min(requested, MAX_PAGE_LIMIT);
}

export function buildCursorMatch(cursor?: string): Record<string, unknown> {
  if (!cursor) {
    return {};
  }
  return { _id: { $lt: cursor } };
}

/**
 * Fetch `limit + 1` rows upstream, then pass them here: if the extra row
 * is present, there's a next page and its `_id` becomes the cursor.
 */
export function paginateResults<T extends { _id: Types.ObjectId }>(
  fetchedRows: T[],
  limit: number,
): CursorPaginationResult<T> {
  const hasMore = fetchedRows.length > limit;
  const items = hasMore ? fetchedRows.slice(0, limit) : fetchedRows;
  const nextCursor = hasMore ? (items[items.length - 1]?._id.toString() ?? null) : null;

  return { items, nextCursor };
}
