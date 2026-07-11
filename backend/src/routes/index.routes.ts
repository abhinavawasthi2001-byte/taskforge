import { Router } from 'express';

import authRoutes from '@/routes/auth.routes';
import boardRoutes from '@/routes/board.routes';
import favoriteRoutes from '@/routes/favorite.routes';
import healthRoutes from '@/routes/health.routes';
import issueRoutes from '@/routes/issue.routes';
import pinnedItemRoutes from '@/routes/pinnedItem.routes';
import projectRoutes from '@/routes/project.routes';
import projectTemplateRoutes from '@/routes/projectTemplate.routes';
import releaseRoutes from '@/routes/release.routes';
import searchRoutes from '@/routes/search.routes';
import sprintRoutes from '@/routes/sprint.routes';
import workspaceRoutes from '@/routes/workspace.routes';

/**
 * Mounts every feature router under its own path segment.
 * `app.ts` only ever imports this single aggregator, so adding a new
 * resource (projects, issues, users, ...) means adding one line here.
 */
const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/projects', projectRoutes);
router.use('/project-templates', projectTemplateRoutes);
router.use('/issues', issueRoutes);
router.use('/boards', boardRoutes);
router.use('/sprints', sprintRoutes);
router.use('/releases', releaseRoutes);
router.use('/search', searchRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/pinned', pinnedItemRoutes);

export default router;
