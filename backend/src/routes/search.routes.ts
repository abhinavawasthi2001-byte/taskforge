import { Router } from 'express';

import * as commandHistoryController from '@/controllers/commandHistory.controller';
import * as recentItemController from '@/controllers/recentItem.controller';
import * as recentSearchController from '@/controllers/recentSearch.controller';
import * as savedSearchController from '@/controllers/savedSearch.controller';
import * as searchController from '@/controllers/search.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import {
  requireWorkspaceMemberFromBody,
  requireWorkspaceMemberFromQuery,
} from '@/middlewares/searchAccess.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  createSavedSearchSchema,
  duplicateSavedSearchSchema,
  executeSavedSearchQuerySchema,
  globalSearchQuerySchema,
  listCommandHistoryQuerySchema,
  listRecentItemsQuerySchema,
  listRecentSearchesQuerySchema,
  listSavedSearchesQuerySchema,
  recordCommandSchema,
  recordRecentItemSchema,
  searchIssuesQuerySchema,
  searchProjectsQuerySchema,
  searchQuerySchema,
  searchUsersQuerySchema,
  updateSavedSearchSchema,
} from '@/validators/search.validators';

const router = Router();

router.use(authenticate);

// ── Core search ──────────────────────────────────────────────────────────
// No workspace-membership guard on `/` or `/global` — both resolve their
// OWN scope from the requester's actual memberships (`searchScope.service.ts`),
// since a workspace-less global search spans every workspace the caller
// belongs to, not one named in the URL/query to gate against.
router.get('/', validateQuery(searchQuerySchema), asyncHandler(searchController.search));
router.get('/global', validateQuery(globalSearchQuerySchema), asyncHandler(searchController.globalSearch));
router.get(
  '/issues',
  validateQuery(searchIssuesQuerySchema),
  requireWorkspaceMemberFromQuery,
  asyncHandler(searchController.searchIssues),
);
router.get(
  '/projects',
  validateQuery(searchProjectsQuerySchema),
  requireWorkspaceMemberFromQuery,
  asyncHandler(searchController.searchProjects),
);
router.get(
  '/users',
  validateQuery(searchUsersQuerySchema),
  requireWorkspaceMemberFromQuery,
  asyncHandler(searchController.searchUsers),
);

// ── Saved searches / views ───────────────────────────────────────────────
router.post(
  '/saved',
  validateBody(createSavedSearchSchema),
  requireWorkspaceMemberFromBody,
  asyncHandler(savedSearchController.createSavedSearch),
);
router.get(
  '/saved',
  validateQuery(listSavedSearchesQuerySchema),
  requireWorkspaceMemberFromQuery,
  asyncHandler(savedSearchController.listSavedSearches),
);
router.patch(
  '/saved/:id',
  validateBody(updateSavedSearchSchema),
  asyncHandler(savedSearchController.updateSavedSearch),
);
router.delete('/saved/:id', asyncHandler(savedSearchController.deleteSavedSearch));
router.post(
  '/saved/:id/duplicate',
  validateBody(duplicateSavedSearchSchema),
  asyncHandler(savedSearchController.duplicateSavedSearch),
);
router.get(
  '/saved/:id/execute',
  validateQuery(executeSavedSearchQuerySchema),
  asyncHandler(savedSearchController.executeSavedSearch),
);

// ── Recent searches ──────────────────────────────────────────────────────
router.get(
  '/recent',
  validateQuery(listRecentSearchesQuerySchema),
  asyncHandler(recentSearchController.listRecentSearches),
);
router.delete('/recent/:id', asyncHandler(recentSearchController.deleteRecentSearch));
router.delete('/recent', asyncHandler(recentSearchController.clearRecentSearches));

// ── Recent items ("Recently Viewed") ─────────────────────────────────────
router.get(
  '/recent-items',
  validateQuery(listRecentItemsQuerySchema),
  requireWorkspaceMemberFromQuery,
  asyncHandler(recentItemController.listRecentItems),
);
router.post(
  '/recent-items',
  validateBody(recordRecentItemSchema),
  requireWorkspaceMemberFromBody,
  asyncHandler(recentItemController.recordRecentItem),
);

// ── Command palette history ──────────────────────────────────────────────
router.get(
  '/commands',
  validateQuery(listCommandHistoryQuerySchema),
  asyncHandler(commandHistoryController.listRecentCommands),
);
router.post(
  '/commands',
  validateBody(recordCommandSchema),
  requireWorkspaceMemberFromBody,
  asyncHandler(commandHistoryController.recordCommand),
);

export default router;
