import { z } from 'zod';

import {
  FAVORITABLE_ENTITY_TYPES,
  PINNABLE_ENTITY_TYPES,
  RECENT_ITEM_ENTITY_TYPES,
  SAVED_SEARCH_VISIBILITIES,
  SEARCHABLE_ENTITY_TYPES,
} from '@/constants/search.constants';

const objectIdSchema = z.string().trim().min(1);

// ── Search ───────────────────────────────────────────────────────────────

export const globalSearchQuerySchema = z.object({
  q: z.string().trim().min(1, 'A search term is required'),
});
export type GlobalSearchQuery = z.infer<typeof globalSearchQuerySchema>;

const csvEntityTypes = z
  .string()
  .transform((value) => value.split(',').map((v) => v.trim()))
  .pipe(z.array(z.enum(SEARCHABLE_ENTITY_TYPES)))
  .optional();

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, 'A search term is required'),
  entityTypes: csvEntityTypes,
  workspaceId: objectIdSchema.optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const searchProjectsQuerySchema = z.object({
  q: z.string().trim().min(1),
  workspaceId: objectIdSchema,
  limit: z.coerce.number().int().positive().max(50).optional(),
});
export type SearchProjectsQuery = z.infer<typeof searchProjectsQuerySchema>;

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().min(1),
  workspaceId: objectIdSchema,
  limit: z.coerce.number().int().positive().max(50).optional(),
});
export type SearchUsersQuery = z.infer<typeof searchUsersQuerySchema>;

/** `q` defaults to an empty string (matches every issue in scope) — the Advanced Search page can load with just a default sort before the user has typed a query-language expression. */
export const searchIssuesQuerySchema = z.object({
  q: z.string().trim().default(''),
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type SearchIssuesQuery = z.infer<typeof searchIssuesQuerySchema>;

// ── Saved searches ───────────────────────────────────────────────────────

export const createSavedSearchSchema = z.object({
  workspaceId: objectIdSchema,
  name: z.string().trim().min(1, 'Name is required').max(100),
  projectId: objectIdSchema.nullable().optional(),
  queryString: z.string().trim().min(1, 'Query is required').max(2000),
  visibility: z.enum(SAVED_SEARCH_VISIBILITIES).optional(),
});
export type CreateSavedSearchInput = z.infer<typeof createSavedSearchSchema>;

export const updateSavedSearchSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    projectId: objectIdSchema.nullable(),
    queryString: z.string().trim().min(1).max(2000),
    visibility: z.enum(SAVED_SEARCH_VISIBILITIES),
    order: z.coerce.number().int().min(0),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateSavedSearchInput = z.infer<typeof updateSavedSearchSchema>;

export const listSavedSearchesQuerySchema = z.object({
  workspaceId: objectIdSchema,
});
export type ListSavedSearchesQuery = z.infer<typeof listSavedSearchesQuerySchema>;

export const duplicateSavedSearchSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});
export type DuplicateSavedSearchInput = z.infer<typeof duplicateSavedSearchSchema>;

export const executeSavedSearchQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type ExecuteSavedSearchQuery = z.infer<typeof executeSavedSearchQuerySchema>;

// ── Recent searches ──────────────────────────────────────────────────────

export const listRecentSearchesQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(50).optional(),
});
export type ListRecentSearchesQuery = z.infer<typeof listRecentSearchesQuerySchema>;

// ── Favorites / Pinned items ─────────────────────────────────────────────

export const createFavoriteSchema = z.object({
  entityType: z.enum(FAVORITABLE_ENTITY_TYPES),
  entityId: objectIdSchema,
});
export type CreateFavoriteInput = z.infer<typeof createFavoriteSchema>;

export const listFavoritesQuerySchema = z.object({
  entityType: z.enum(FAVORITABLE_ENTITY_TYPES).optional(),
});
export type ListFavoritesQuery = z.infer<typeof listFavoritesQuerySchema>;

export const createPinnedItemSchema = z.object({
  entityType: z.enum(PINNABLE_ENTITY_TYPES),
  entityId: objectIdSchema,
});
export type CreatePinnedItemInput = z.infer<typeof createPinnedItemSchema>;

export const listPinnedItemsQuerySchema = z.object({
  entityType: z.enum(PINNABLE_ENTITY_TYPES).optional(),
});
export type ListPinnedItemsQuery = z.infer<typeof listPinnedItemsQuerySchema>;

// ── Recent items ─────────────────────────────────────────────────────────

export const recordRecentItemSchema = z.object({
  entityType: z.enum(RECENT_ITEM_ENTITY_TYPES),
  entityId: objectIdSchema,
  workspaceId: objectIdSchema,
});
export type RecordRecentItemInput = z.infer<typeof recordRecentItemSchema>;

export const listRecentItemsQuerySchema = z.object({
  workspaceId: objectIdSchema,
  entityType: z.enum(RECENT_ITEM_ENTITY_TYPES).optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
});
export type ListRecentItemsQuery = z.infer<typeof listRecentItemsQuerySchema>;

// ── Command history ──────────────────────────────────────────────────────

export const recordCommandSchema = z.object({
  workspaceId: objectIdSchema,
  commandId: z.string().trim().min(1).max(100),
  label: z.string().trim().min(1).max(200),
});
export type RecordCommandInput = z.infer<typeof recordCommandSchema>;

export const listCommandHistoryQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(50).optional(),
});
export type ListCommandHistoryQuery = z.infer<typeof listCommandHistoryQuerySchema>;
