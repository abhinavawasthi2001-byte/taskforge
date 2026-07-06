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

/** Category a custom `ProjectStatus` belongs to — drives board column grouping once Boards (a later phase) exist. */
export const STATUS_CATEGORIES = ['todo', 'in_progress', 'done', 'blocked'] as const;
export type StatusCategory = (typeof STATUS_CATEGORIES)[number];

/**
 * Fixed system issue types — NOT a custom per-project model. The spec's
 * database model list has no dedicated "IssueType" model and the
 * endpoint list has no issue-type CRUD (unlike Labels/Statuses/
 * Priorities, which get full CRUD), so only `defaultIssueType` is
 * configurable per project; the type list itself is a constant until a
 * later phase (if ever) promotes it to a real per-project resource.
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

/** Seed order for `ProjectPriority` rows created when no template supplies its own. */
export const DEFAULT_PRIORITIES: ReadonlyArray<{ name: string; color: string; order: number }> = [
  { name: 'Lowest', color: '#94a3b8', order: 0 },
  { name: 'Low', color: '#60a5fa', order: 1 },
  { name: 'Medium', color: '#fbbf24', order: 2 },
  { name: 'High', color: '#fb923c', order: 3 },
  { name: 'Critical', color: '#f87171', order: 4 },
];

/** Seed order for `ProjectStatus` rows created when no template supplies its own. */
export const DEFAULT_STATUSES: ReadonlyArray<{
  name: string;
  color: string;
  category: StatusCategory;
  order: number;
}> = [
  { name: 'Todo', color: '#94a3b8', category: 'todo', order: 0 },
  { name: 'In Progress', color: '#60a5fa', category: 'in_progress', order: 1 },
  { name: 'Blocked', color: '#f87171', category: 'blocked', order: 2 },
  { name: 'Done', color: '#4ade80', category: 'done', order: 3 },
];
