/**
 * Phase 9 — Notifications, Activity Center & Real-Time Collaboration.
 *
 * NOTIFICATION_TYPES is a closed enum (like Phase 6/7's activity actions,
 * unlike the free-string workspace/project/issue activity actions) because
 * preference gating switches on it — an unknown type couldn't be classified
 * as "mention-ish" or "assignment-ish" for the `mentions_only`/
 * `assigned_only` modes.
 *
 * The spec's "Workflow Triggered"/"Automation Triggered" types are
 * deliberately absent: no workflow/automation engine exists in any phase,
 * and this app never ships dead enum values for features that can't fire
 * (see docs/phase-9-notifications.md). Adding a type later is one line
 * here plus a dispatch call at the new feature's own hook point.
 */
export const NOTIFICATION_TYPES = [
  'issue_assigned',
  'issue_mention',
  'comment_mention',
  'issue_commented',
  'issue_updated',
  'issue_status_changed',
  'issue_priority_changed',
  'sprint_started',
  'sprint_completed',
  'project_added',
  'workspace_invitation',
  'member_joined',
  'member_left',
  'release_published',
  'announcement_published',
  'system',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Types that count as "someone called me out personally" for the `mentions_only` preference mode. */
export const MENTION_NOTIFICATION_TYPES: readonly NotificationType[] = [
  'issue_mention',
  'comment_mention',
];

/** Types that count as "work handed to me" for the `assigned_only` preference mode (mentions are included too — muting a direct call-out is never what that mode means). */
export const ASSIGNED_NOTIFICATION_TYPES: readonly NotificationType[] = [
  'issue_assigned',
  'issue_mention',
  'comment_mention',
];

/**
 * Channels a user can toggle per scope. `in_app` covers BOTH the stored
 * notification row and its live `notification:new` socket delivery — the
 * WebSocket is the transport for the in-app channel, not a channel a user
 * could keep while turning in-app off. `push` is the browser Notification
 * API, triggered client-side from the same socket event (no service-worker
 * web-push infrastructure exists — documented decision). Slack/Teams/
 * Discord are future channels: adding one means a new sender in
 * `notification.service.ts#deliver`, no schema change.
 */
export const NOTIFICATION_CHANNELS = ['in_app', 'email', 'push'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_MODES = ['all', 'mentions_only', 'assigned_only', 'disabled'] as const;
export type NotificationMode = (typeof NOTIFICATION_MODES)[number];

export const DIGEST_FREQUENCIES = ['none', 'daily', 'weekly'] as const;
export type DigestFrequency = (typeof DIGEST_FREQUENCIES)[number];

/** What a notification links to — drives the frontend's deep-link routing (`buildEntityRoute`-style). */
export const NOTIFICATION_ENTITY_TYPES = [
  'issue',
  'comment',
  'sprint',
  'release',
  'project',
  'workspace',
  'announcement',
] as const;
export type NotificationEntityType = (typeof NOTIFICATION_ENTITY_TYPES)[number];

/**
 * The unified Activity feed's closed action enum — the spec's ACTIVITY
 * TYPES list verbatim. This feed (the `Activity` model) is written at the
 * same Phase 9 hook points that dispatch notifications; the five
 * pre-existing per-entity logs (WorkspaceActivity/ProjectActivity/
 * IssueActivity/BoardActivity/SprintActivity) are untouched and remain the
 * complete per-entity histories. See docs/phase-9-notifications.md for why
 * a unified write-time feed beats a read-time $unionWith across five
 * collections here.
 */
export const ACTIVITY_ACTIONS = [
  'issue.created',
  'issue.updated',
  'issue.status_changed',
  'issue.priority_changed',
  'comment.added',
  'attachment.uploaded',
  'member.added',
  'member.removed',
  'sprint.started',
  'sprint.completed',
  'board.updated',
  'project.updated',
  'workspace.updated',
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];
