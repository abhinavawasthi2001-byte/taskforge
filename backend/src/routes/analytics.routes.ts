import { Router } from 'express';

import * as analyticsController from '@/controllers/analytics.controller';
import * as dashboardController from '@/controllers/dashboard.controller';
import * as reportController from '@/controllers/report.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateBody } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  createDashboardSchema,
  updateDashboardSchema,
  createReportSchema,
  updateReportSchema,
  scheduleReportSchema,
} from '@/validators/analytics.validators';

const router = Router();

router.use(authenticate);

// ── Calculators & Metrics ───────────────────────────────────────────────────
router.get('/workspace', asyncHandler(analyticsController.getWorkspaceSummary));
router.get('/workload', asyncHandler(analyticsController.getWorkspaceWorkload));
router.get('/sprint/:id/burndown', asyncHandler(analyticsController.getSprintBurndown));
router.get('/sprint/:id/burnup', asyncHandler(analyticsController.getSprintBurnup));
router.get('/project/:id/velocity', asyncHandler(analyticsController.getProjectVelocity));

// ── Custom Dashboards ────────────────────────────────────────────────────────
router.get('/dashboards', asyncHandler(dashboardController.listDashboards));
router.post('/dashboards', validateBody(createDashboardSchema), asyncHandler(dashboardController.createDashboard));
router.get('/dashboards/:id', asyncHandler(dashboardController.getDashboard));
router.patch('/dashboards/:id', validateBody(updateDashboardSchema), asyncHandler(dashboardController.updateDashboard));
router.delete('/dashboards/:id', asyncHandler(dashboardController.deleteDashboard));
router.post('/dashboards/:id/duplicate', asyncHandler(dashboardController.duplicateDashboard));

// ── Saved Reports & Schedules ────────────────────────────────────────────────
router.get('/reports', asyncHandler(reportController.listReports));
router.post('/reports', validateBody(createReportSchema), asyncHandler(reportController.createReport));
router.get('/reports/:id', asyncHandler(reportController.getReport));
router.patch('/reports/:id', validateBody(updateReportSchema), asyncHandler(reportController.updateReport));
router.delete('/reports/:id', asyncHandler(reportController.deleteReport));
router.post('/reports/schedule', validateBody(scheduleReportSchema), asyncHandler(reportController.scheduleReport));

export default router;
