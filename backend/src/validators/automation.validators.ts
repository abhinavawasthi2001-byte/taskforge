import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

// ── CustomField Validators ──────────────────────────────────────────────────

export const createCustomFieldSchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.nullable().optional(),
  name: z.string().min(1, 'Name is required').max(50),
  description: z.string().max(200).nullable().optional(),
  type: z.enum(['short_text', 'long_text', 'number', 'date', 'checkbox', 'single_select', 'multi_select', 'user']),
  config: z
    .object({
      options: z.array(z.string()).optional(),
      defaultValue: z.any().optional(),
      isRequired: z.boolean().optional(),
      isUnique: z.boolean().optional(),
      placeholder: z.string().optional(),
    })
    .optional(),
});

export const setFieldValueSchema = z.object({
  fieldId: objectIdSchema,
  value: z.any(),
});

// ── Workflow Validators ──────────────────────────────────────────────────────

const workflowTransitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  fromState: z.string(),
  toState: z.string(),
  requiredRoles: z.array(z.string()).default([]),
});

export const createWorkflowSchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.nullable().optional(),
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(200).nullable().optional(),
  states: z.array(z.string()).min(1, 'At least one state is required'),
  transitions: z.array(workflowTransitionSchema).optional(),
});

export const updateWorkflowSchema = z.object({
  title: z.string().max(100).optional(),
  description: z.string().max(200).optional(),
  states: z.array(z.string()).optional(),
  transitions: z.array(workflowTransitionSchema).optional(),
  isPublished: z.boolean().optional(),
});

// ── Automation Rules Validators ──────────────────────────────────────────────

const conditionSchema = z.object({
  field: z.string(),
  operator: z.enum(['equals', 'not_equals', 'contains']),
  value: z.string(),
});

const actionSchema = z.object({
  type: z.enum(['assign_user', 'change_status', 'change_priority', 'send_email']),
  value: z.string(),
});

export const createAutomationRuleSchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.nullable().optional(),
  title: z.string().min(1, 'Title is required').max(100),
  trigger: z.enum(['issue_created', 'status_changed', 'comment_added']),
  conditions: z.array(conditionSchema).default([]),
  actions: z.array(actionSchema).min(1, 'At least one action is required'),
});

export const updateAutomationRuleSchema = z.object({
  title: z.string().max(100).optional(),
  isActive: z.boolean().optional(),
  conditions: z.array(conditionSchema).optional(),
  actions: z.array(actionSchema).optional(),
});

// ── Webhooks Validators ─────────────────────────────────────────────────────

export const createWebhookSchema = z.object({
  workspaceId: objectIdSchema,
  url: z.string().url('Invalid webhook destination URL'),
  secretToken: z.string().min(8, 'Secret token must be at least 8 characters'),
  events: z.array(z.string()).min(1, 'At least one event subscription is required'),
});

// ── API Token (PAT) Validators ──────────────────────────────────────────────

export const generatePatSchema = z.object({
  name: z.string().min(1, 'Token name is required').max(50),
  scopes: z.array(z.enum(['read', 'write', 'admin'])).min(1, 'At least one scope scope is required'),
  ttlDays: z.number().min(1).optional(),
});
