import { Router } from 'express';

import authRoutes from '@/routes/auth.routes';
import boardRoutes from '@/routes/board.routes';
import healthRoutes from '@/routes/health.routes';
import issueRoutes from '@/routes/issue.routes';
import projectRoutes from '@/routes/project.routes';
import projectTemplateRoutes from '@/routes/projectTemplate.routes';
import releaseRoutes from '@/routes/release.routes';
import searchRoutes from '@/routes/search.routes';
import sprintRoutes from '@/routes/sprint.routes';
import workspaceRoutes from '@/routes/workspace.routes';
import notificationRoutes from '@/routes/notification.routes';
import analyticsRoutes from '@/routes/analytics.routes';
import automationRoutes from '@/routes/automation.routes';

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
router.use('/notifications', notificationRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/automation', automationRoutes);

export default router;
