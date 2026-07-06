import { Router } from 'express';

import * as searchController from '@/controllers/search.controller';
import * as bulkController from '@/controllers/bulk.controller';
import * as noteController from '@/controllers/note.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateBody } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  saveSearchSchema,
  updateSavedSearchSchema,
  favoriteSchema,
  pinItemSchema,
  bulkUpdateSchema,
  createNoteSchema,
  updateNoteSchema,
} from '@/validators/search.validators';

const router = Router();

router.use(authenticate);

// ── Unified & Advanced Search ────────────────────────────────────────────────
router.get('/global', asyncHandler(searchController.globalSearch));
router.get('/issues', asyncHandler(searchController.searchIssues));

// ── Saved Searches CRUD ──────────────────────────────────────────────────────
router.post(
  '/saved',
  validateBody(saveSearchSchema),
  asyncHandler(searchController.createSavedSearch),
);

router.get(
  '/saved',
  asyncHandler(searchController.listSavedSearches),
);

router.patch(
  '/saved/:id',
  validateBody(updateSavedSearchSchema),
  asyncHandler(searchController.updateSavedSearch),
);

router.delete(
  '/saved/:id',
  asyncHandler(searchController.deleteSavedSearch),
);

router.get('/recent', asyncHandler(searchController.listRecentSearches));

// ── Favorites Bookmarks ──────────────────────────────────────────────────────
router.get('/favorites', asyncHandler(searchController.listFavorites));

router.post(
  '/favorites',
  validateBody(favoriteSchema),
  asyncHandler(searchController.addFavorite),
);

router.delete(
  '/favorites/:id',
  asyncHandler(searchController.removeFavorite),
);

// ── Pinned Items ─────────────────────────────────────────────────────────────
router.get('/pinned', asyncHandler(searchController.listPinned));

router.post(
  '/pinned',
  validateBody(pinItemSchema),
  asyncHandler(searchController.pinItem),
);

router.delete(
  '/pinned/:id',
  asyncHandler(searchController.unpinItem),
);

// ── Recent Views ──────────────────────────────────────────────────────────────
router.get('/recents', asyncHandler(searchController.listRecentViews));
router.post('/recents/log', asyncHandler(searchController.logView));

// ── Bulk Actions ──────────────────────────────────────────────────────────────
router.post(
  '/issues/bulk',
  validateBody(bulkUpdateSchema),
  asyncHandler(bulkController.bulkUpdateIssues),
);

// ── Markdown Scratchpad Notes ────────────────────────────────────────────────
router.post(
  '/notes',
  validateBody(createNoteSchema),
  asyncHandler(noteController.createNote),
);

router.get(
  '/notes',
  asyncHandler(noteController.listNotes),
);

router.patch(
  '/notes/:id',
  validateBody(updateNoteSchema),
  asyncHandler(noteController.updateNote),
);

router.delete(
  '/notes/:id',
  asyncHandler(noteController.deleteNote),
);

export default router;
