import { Router } from 'express';

import authRoutes from '@/routes/auth.routes';
import healthRoutes from '@/routes/health.routes';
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

export default router;
