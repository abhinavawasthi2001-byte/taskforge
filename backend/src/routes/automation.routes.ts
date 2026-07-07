import { Router } from 'express';

import * as customFieldController from '@/controllers/customField.controller';
import * as workflowController from '@/controllers/workflow.controller';
import * as automationController from '@/controllers/automation.controller';
import * as webhookController from '@/controllers/webhook.controller';
import * as apiTokenController from '@/controllers/apiToken.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateBody } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  createCustomFieldSchema,
  setFieldValueSchema,
  createWorkflowSchema,
  updateWorkflowSchema,
  createAutomationRuleSchema,
  updateAutomationRuleSchema,
  createWebhookSchema,
  generatePatSchema,
} from '@/validators/automation.validators';

const router = Router();

router.use(authenticate);

// ── Custom Fields ────────────────────────────────────────────────────────────
router.post('/custom-fields', validateBody(createCustomFieldSchema), asyncHandler(customFieldController.createField));
router.get('/custom-fields', asyncHandler(customFieldController.listFields));
router.delete('/custom-fields/:id', asyncHandler(customFieldController.deleteField));
router.post('/issues/:issueId/fields', validateBody(setFieldValueSchema), asyncHandler(customFieldController.setFieldValue));
router.get('/issues/:issueId/fields', asyncHandler(customFieldController.getFieldValues));

// ── Workflows ────────────────────────────────────────────────────────────────
router.post('/workflows', validateBody(createWorkflowSchema), asyncHandler(workflowController.createWorkflow));
router.get('/workflows', asyncHandler(workflowController.listWorkflows));
router.patch('/workflows/:id', validateBody(updateWorkflowSchema), asyncHandler(workflowController.updateWorkflow));
router.delete('/workflows/:id', asyncHandler(workflowController.deleteWorkflow));

// ── Automation Rules ─────────────────────────────────────────────────────────
router.post('/automation/rules', validateBody(createAutomationRuleSchema), asyncHandler(automationController.createRule));
router.get('/automation/rules', asyncHandler(automationController.listRules));
router.patch('/automation/rules/:id', validateBody(updateAutomationRuleSchema), asyncHandler(automationController.updateRule));
router.delete('/automation/rules/:id', asyncHandler(automationController.deleteRule));

// ── Webhooks ─────────────────────────────────────────────────────────────────
router.post('/webhooks', validateBody(createWebhookSchema), asyncHandler(webhookController.createWebhook));
router.get('/webhooks', asyncHandler(webhookController.listWebhooks));
router.delete('/webhooks/:id', asyncHandler(webhookController.deleteWebhook));
router.get('/webhooks/:id/logs', asyncHandler(webhookController.getLogs));

// ── Personal Access Tokens (PATs) ────────────────────────────────────────────
router.post('/tokens', validateBody(generatePatSchema), asyncHandler(apiTokenController.generateToken));
router.get('/tokens', asyncHandler(apiTokenController.listTokens));
router.delete('/tokens/:id', asyncHandler(apiTokenController.revokeToken));

export default router;
