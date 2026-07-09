export const PROJECT_VISIBILITIES = ['public', 'private', 'internal'] as const;
export type ProjectVisibility = (typeof PROJECT_VISIBILITIES)[number];

/**
 * The project's own lifecycle stage — distinct from `ProjectStatus` (the
 * per-project, customizable *issue workflow* statuses like "In Review").
 * Archiving a project sets this to `archived` directly; there's no
 * separate `isArchived` boolean like `Workspace` has, since this enum
 * already has an unambiguous slot for it and a second flag would risk
 * disagreeing with it.
 */
export const PROJECT_LIFECYCLE_STATUSES = ['planning', 'active', 'completed', 'archived'] as const;
export type ProjectLifecycleStatus = (typeof PROJECT_LIFECYCLE_STATUSES)[number];

export const PROJECT_MEMBER_STATUSES = ['active', 'suspended'] as const;
export type ProjectMemberStatus = (typeof PROJECT_MEMBER_STATUSES)[number];

/**
 * Category a custom `ProjectStatus` belongs to — drives board column
 * grouping once Boards (Phase 6) exist. `cancelled` was added in Phase 5
 * alongside the "Cancelled" default status — it's a distinct terminal
 * state from `done` (an issue that was closed without being completed),
 * which Phase 6's board columns will want to tell apart from `done`.
 */
export const STATUS_CATEGORIES = ['todo', 'in_progress', 'done', 'blocked', 'cancelled'] as const;
export type StatusCategory = (typeof STATUS_CATEGORIES)[number];

/**
 * Fixed system issue types — NOT a custom per-project model, matching
 * the Phase 5 spec's own DB-model list (no "IssueType" model) and
 * endpoint list (no issue-type CRUD, unlike Labels/Statuses/Priorities).
 * Extended in Phase 5 from the original 5-type placeholder to the full
 * 11 types the Issue Management spec requires — additive, so every
 * `defaultIssueType`/`Issue.type` value written under Phase 4 remains valid.
 */
export const ISSUE_TYPES = [
  'task',
  'bug',
  'story',
  'epic',
  'subtask',
  'spike',
  'improvement',
  'research',
  'hotfix',
  'feature_request',
  'support',
] as const;
export type IssueType = (typeof ISSUE_TYPES)[number];

export const DEFAULT_PROJECT_COLOR = '#4f46e5';
export const DEFAULT_LABEL_COLOR = '#6b7280';
export const DEFAULT_STATUS_COLOR = '#94a3b8';
export const DEFAULT_PRIORITY_COLOR = '#94a3b8';

/**
 * Seed order for `ProjectPriority` rows created when no template supplies
 * its own. `Urgent` was added in Phase 5 to match the Issue Management
 * spec's priority list (Lowest→Critical existed since Phase 4) — appended
 * at the end so existing projects' priority ordering is unaffected.
 */
export const DEFAULT_PRIORITIES: ReadonlyArray<{ name: string; color: string; order: number }> = [
  { name: 'Lowest', color: '#94a3b8', order: 0 },
  { name: 'Low', color: '#60a5fa', order: 1 },
  { name: 'Medium', color: '#fbbf24', order: 2 },
  { name: 'High', color: '#fb923c', order: 3 },
  { name: 'Critical', color: '#f87171', order: 4 },
  { name: 'Urgent', color: '#dc2626', order: 5 },
];

/**
 * Seed order for `ProjectStatus` rows created when no template supplies
 * its own. Phase 4 only needed a minimal 4-status workflow (no Issues
 * existed yet); Phase 5 extends it to the full 8-status workflow the
 * Issue Management spec lists — existing projects' `ProjectStatus` rows
 * are untouched, this only changes what's seeded for NEW projects.
 */
export const DEFAULT_STATUSES: ReadonlyArray<{
  name: string;
  color: string;
  category: StatusCategory;
  order: number;
}> = [
  { name: 'Todo', color: '#94a3b8', category: 'todo', order: 0 },
  { name: 'In Progress', color: '#60a5fa', category: 'in_progress', order: 1 },
  { name: 'In Review', color: '#a78bfa', category: 'in_progress', order: 2 },
  { name: 'QA', color: '#38bdf8', category: 'in_progress', order: 3 },
  { name: 'Blocked', color: '#f87171', category: 'blocked', order: 4 },
  { name: 'Done', color: '#4ade80', category: 'done', order: 5 },
  { name: 'Closed', color: '#22c55e', category: 'done', order: 6 },
  { name: 'Cancelled', color: '#64748b', category: 'cancelled', order: 7 },
];
