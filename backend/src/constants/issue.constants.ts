/**
 * Issue-domain constants (Phase 5). Issue `type` reuses `ISSUE_TYPES`
 * from `project.constants.ts` (it already existed as a Phase 4
 * placeholder); status/priority/labels are NOT re-modeled here — an
 * Issue's status/priority/labels are foreign keys into the project's own
 * `ProjectStatus`/`ProjectPriority`/`ProjectLabel` collections (Phase 4),
 * so a workflow customized for one project doesn't leak into another.
 */

/**
 * Symmetric-typed link edges between two issues, stored as `IssueRelation`
 * rows. Parent/Child is deliberately NOT here — it's a direct
 * `Issue.parentIssueId` foreign key (see `issue.model.ts`), not a typed
 * link, since it's a single-valued hierarchy relationship rather than a
 * many-to-many graph edge. Creating a `blocks` relation auto-creates the
 * inverse `blocked_by` row on the other issue (and `duplicates` ↔
 * `duplicated_by`, `depends_on` ↔ `depended_on_by`); `relates_to` is its
 * own inverse (symmetric).
 */
export const ISSUE_RELATION_TYPES = [
  'blocks',
  'blocked_by',
  'duplicates',
  'duplicated_by',
  'depends_on',
  'depended_on_by',
  'relates_to',
] as const;
export type IssueRelationType = (typeof ISSUE_RELATION_TYPES)[number];

/** The other half of each relation pair — used to auto-create the inverse row. `relates_to` maps to itself. */
export const ISSUE_RELATION_INVERSE: Record<IssueRelationType, IssueRelationType> = {
  blocks: 'blocked_by',
  blocked_by: 'blocks',
  duplicates: 'duplicated_by',
  duplicated_by: 'duplicates',
  depends_on: 'depended_on_by',
  depended_on_by: 'depends_on',
  relates_to: 'relates_to',
};

export const ISSUE_TIME_LOG_TYPES = ['manual', 'timer'] as const;
export type IssueTimeLogType = (typeof ISSUE_TIME_LOG_TYPES)[number];

/**
 * `severity`/`reproducibility` are freeform, bug-oriented fields on
 * `Issue` (spec's Issue Information list) rather than their own managed
 * collections — the spec's DB-model list has no "Severity"/"Version"
 * model, unlike Labels/Statuses/Priorities. These option lists back the
 * frontend's dropdowns; the schema itself stores a plain trimmed string
 * so a value typed before a later option-list change doesn't become
 * invalid data.
 */
export const ISSUE_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
export type IssueSeverity = (typeof ISSUE_SEVERITIES)[number];

export const ISSUE_REPRODUCIBILITIES = [
  'always',
  'sometimes',
  'rarely',
  'unable_to_reproduce',
] as const;
export type IssueReproducibility = (typeof ISSUE_REPRODUCIBILITIES)[number];

export const ISSUE_ESTIMATE_UNITS = ['story_points', 'hours', 'days', 'weeks'] as const;
export type IssueEstimateUnit = (typeof ISSUE_ESTIMATE_UNITS)[number];

/** Allowed attachment mime types — deliberately broader than the avatar/image-only `upload.middleware.ts` allowlist. */
export const ISSUE_ATTACHMENT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
] as const;

export const MAX_ISSUE_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024;

/** Fields tracked in `IssueHistory` when changed by `issue.service.ts#update` — anything not listed is silently not audited (e.g. `descriptionText`, a derived field). */
export const AUDITED_ISSUE_FIELDS = [
  'title',
  'description',
  'type',
  'statusId',
  'priorityId',
  'assigneeId',
  'reporterId',
  'sprintId',
  'epicId',
  'parentIssueId',
  'labelIds',
  'storyPoints',
  'originalEstimateMinutes',
  'remainingEstimateMinutes',
  'startDate',
  'dueDate',
  'environment',
  'version',
  'fixVersion',
  'severity',
  'reproducibility',
  'projectId',
] as const;
