/**
 * `personal`/`team` are visibility presets, not structurally different
 * boards — a `personal` board defaults to `visibility: 'private'`, a
 * `team` board to `visibility: 'project'`, and `scrum` is a placeholder
 * type the frontend can filter/label on now so Phase 7 (Sprints) doesn't
 * need a schema migration to distinguish a Scrum board from a Kanban one.
 */
export const BOARD_TYPES = ['kanban', 'scrum', 'personal', 'team'] as const;
export type BoardType = (typeof BOARD_TYPES)[number];

/**
 * `project`: every project member (per Phase 4's visibility-tiered
 * access) can see the board. `private`: only the owner (and, in the
 * future, anyone explicitly shared with — not implemented, see
 * docs/phase-6-boards.md's "Board Members" scope note).
 */
export const BOARD_VISIBILITIES = ['project', 'private'] as const;
export type BoardVisibility = (typeof BOARD_VISIBILITIES[number]);

export const DEFAULT_BOARD_COLOR = '#4f46e5';
export const DEFAULT_COLUMN_COLOR = '#94a3b8';

/**
 * `columnId: null` on a `BoardIssuePosition` means "backlog" — see
 * `board.model.ts`'s doc comment on `IBoardIssuePosition` for the full
 * reasoning. This constant exists purely so nothing hardcodes the literal
 * `null` inline.
 */
export const BACKLOG_COLUMN_ID = null;

/** Human-sentence activity feed actions — mirrors `IssueActivity`'s free-form `action` string, but constrained to a known set since Board activity has a fixed, small vocabulary (unlike Issue's). */
export const BOARD_ACTIVITY_ACTIONS = [
  'board.created',
  'board.updated',
  'board.archived',
  'board.restored',
  'board.duplicated',
  'column.created',
  'column.updated',
  'column.deleted',
  'column.archived',
  'column.restored',
  'columns.reordered',
  'issue.moved',
  'wip_limit.changed',
] as const;
export type BoardActivityAction = (typeof BOARD_ACTIVITY_ACTIONS)[number];
