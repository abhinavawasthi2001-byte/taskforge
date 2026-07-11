export const SPRINT_STATUSES = ['planning', 'active', 'completed', 'cancelled'] as const;
export type SprintStatus = (typeof SPRINT_STATUSES)[number];

export const RETROSPECTIVE_ITEM_CATEGORIES = [
  'went_well',
  'needs_improvement',
  'action_item',
] as const;
export type RetrospectiveItemCategory = (typeof RETROSPECTIVE_ITEM_CATEGORIES)[number];

export const RELEASE_STATUSES = ['upcoming', 'released', 'cancelled'] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

/** Human-sentence activity feed actions — mirrors `BoardActivity`'s closed vocabulary. */
export const SPRINT_ACTIVITY_ACTIONS = [
  'sprint.created',
  'sprint.updated',
  'sprint.started',
  'sprint.completed',
  'sprint.reopened',
  'sprint.cancelled',
  'sprint.archived',
  'sprint.restored',
  'sprint.duplicated',
  'issue.added',
  'issue.removed',
  'goal.added',
  'goal.updated',
  'goal.removed',
] as const;
export type SprintActivityAction = (typeof SPRINT_ACTIVITY_ACTIONS)[number];
