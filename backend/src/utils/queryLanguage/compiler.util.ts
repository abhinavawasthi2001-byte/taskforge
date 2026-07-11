import { Types } from 'mongoose';

import type { ComparisonNode, ParsedQuery, QueryNode, QueryOperator } from '@/utils/queryLanguage/ast.types';
import { QueryLanguageError } from '@/utils/queryLanguage/tokenizer.util';

/**
 * Everything the compiler needs that ISN'T pure syntax — every name-based
 * field (`status = "Done"`, `assignee = Me`) resolves to a set of ids
 * BEFORE compilation, in `search.service.ts`, scoped to whatever
 * projects the requesting user may actually see. The compiler itself
 * stays a pure, synchronous, DB-free function — easy to unit test, and
 * the one place that can never accidentally leak an unscoped Mongo query
 * (there is no repository import in this file to misuse).
 */
export interface QueryCompileContext {
  currentUserId: Types.ObjectId;
  now: Date;
  /** lower-cased status/priority/label name → matching ids across the search's project scope. */
  statusIdsByName: Map<string, Types.ObjectId[]>;
  priorityIdsByName: Map<string, Types.ObjectId[]>;
  labelIdsByName: Map<string, Types.ObjectId[]>;
  /** lower-cased sprint name → ids; `'current'` is pre-populated by the service with every currently-active sprint in scope. */
  sprintIdsByName: Map<string, Types.ObjectId[]>;
  /** lower-cased epic title → ids of matching `type: 'epic'` issues in scope. */
  epicIdsByTitle: Map<string, Types.ObjectId[]>;
  /** lower-cased project name/key → ids, already narrowed to the search's visible scope. */
  projectIdsByName: Map<string, Types.ObjectId[]>;
  /** lower-cased "first last" and email → matching workspace member user ids, for assignee/reporter. */
  userIdsByName: Map<string, Types.ObjectId[]>;
}

export interface CompiledQuery {
  filter: Record<string, unknown>;
  sort: Record<string, 1 | -1> | null;
}

const RELATIVE_DATE_KEYWORDS = new Set([
  'today',
  'yesterday',
  'thisweek',
  'lastweek',
  'thismonth',
  'lastmonth',
]);

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function startOfWeek(date: Date): Date {
  const copy = startOfDay(date);
  const day = copy.getDay();
  copy.setDate(copy.getDate() - day);
  return copy;
}

function startOfMonth(date: Date): Date {
  const copy = startOfDay(date);
  copy.setDate(1);
  return copy;
}

/**
 * Resolves a relative keyword to the PERIOD it names — `{start, end}`
 * (end exclusive). `'today'` is a one-day period, `'thisweek'` a
 * seven-day one, etc. `>`/`<`/`>=`/`<=` only ever need `start` (the
 * period's boundary); `=` needs the FULL range — "created = Today" must
 * mean "sometime today," not "at or after today began forever into the
 * future," which a single `$gte` would otherwise (incorrectly) match.
 */
function resolveRelativeDateRange(keyword: string, now: Date): { start: Date; end: Date } {
  switch (keyword) {
    case 'today': {
      const start = startOfDay(now);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return { start, end };
    }
    case 'yesterday': {
      const end = startOfDay(now);
      const start = new Date(end);
      start.setDate(start.getDate() - 1);
      return { start, end };
    }
    case 'thisweek': {
      const start = startOfWeek(now);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      return { start, end };
    }
    case 'lastweek': {
      const end = startOfWeek(now);
      const start = new Date(end);
      start.setDate(start.getDate() - 7);
      return { start, end };
    }
    case 'thismonth': {
      const start = startOfMonth(now);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      return { start, end };
    }
    case 'lastmonth': {
      const end = startOfMonth(now);
      const start = new Date(end);
      start.setMonth(start.getMonth() - 1);
      return { start, end };
    }
    default:
      throw new QueryLanguageError(`Unknown relative date '${keyword}'`, 0);
  }
}

function resolveDateRange(rawValue: string, ctx: QueryCompileContext): { start: Date; end: Date } {
  const lower = rawValue.toLowerCase();
  if (RELATIVE_DATE_KEYWORDS.has(lower)) {
    return resolveRelativeDateRange(lower, ctx.now);
  }
  const parsed = new Date(rawValue);
  if (Number.isNaN(parsed.getTime())) {
    throw new QueryLanguageError(`'${rawValue}' is not a recognized date`, 0);
  }
  // A bare literal date (no relative keyword) is treated as a whole-day range too — "due = 2026-07-11" means anytime that day.
  const start = startOfDay(parsed);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

function dateComparisonClause(operator: QueryOperator, rawValue: string, ctx: QueryCompileContext): Record<string, unknown> {
  const { start, end } = resolveDateRange(rawValue, ctx);
  switch (operator) {
    case '=':
      return { $gte: start, $lt: end };
    // `$not` over a multi-key operator document negates their conjunction (NOT(gte(start) AND lt(end))), i.e. "outside the period" — exactly what "!=" should mean for a whole period, not just "before it started."
    case '!=':
      return { $not: { $gte: start, $lt: end } };
    case '>':
      return { $gte: end };
    case '>=':
      return { $gte: start };
    case '<':
      return { $lt: start };
    case '<=':
      return { $lt: end };
  }
}

function numberComparisonClause(operator: QueryOperator, value: number): Record<string, number> {
  switch (operator) {
    case '=':
      return { $eq: value };
    case '!=':
      return { $ne: value };
    case '>':
      return { $gt: value };
    case '>=':
      return { $gte: value };
    case '<':
      return { $lt: value };
    case '<=':
      return { $lte: value };
  }
}

/** id-lookup fields (status/priority/label/sprint/epic/project/assignee/reporter) only support equality/inequality — "greater than a label" has no meaning. */
function requireEqualityOperator(field: string, operator: QueryOperator): void {
  if (operator !== '=' && operator !== '!=') {
    throw new QueryLanguageError(`Field '${field}' only supports '=' or '!='`, 0);
  }
}

/** `$nin` is correct for both scalar id fields (`statusId`) and array id fields (`labelIds`) in MongoDB — "none of the array's elements are in this set" is exactly the array-field negation semantics we want, so no separate branch is needed for the two shapes. */
function lookupClause(
  operator: QueryOperator,
  mongoField: string,
  ids: Types.ObjectId[],
): Record<string, unknown> {
  if (ids.length === 0) {
    // A name that resolved to nothing must still behave like "no matches" for '=', and "matches everything" for '!=' — never silently ignored.
    return operator === '=' ? { [mongoField]: { $in: [] } } : {};
  }
  return operator === '=' ? { [mongoField]: { $in: ids } } : { [mongoField]: { $nin: ids } };
}

type FieldHandler = (operator: QueryOperator, rawValue: string, ctx: QueryCompileContext) => Record<string, unknown>;

/**
 * One entry per supported field. Adding a new searchable field (e.g. a
 * future `customFields.x`) means adding one entry here — the tokenizer,
 * parser, and AST are already fully generic and need no changes.
 */
const FIELD_HANDLERS: Record<string, FieldHandler> = {
  key: (operator, value) => {
    if (operator !== '=' && operator !== '!=') {
      throw new QueryLanguageError("Field 'key' only supports '=' or '!='", 0);
    }
    const clause = { $regex: `^${escapeRegExp(value)}$`, $options: 'i' };
    return operator === '=' ? { key: clause } : { key: { $not: clause } };
  },
  title: (operator, value) => textClause('title', operator, value),
  description: (operator, value) => textClause('descriptionText', operator, value),
  version: (operator, value) => {
    requireEqualityOperator('version', operator);
    const clause = { $regex: escapeRegExp(value), $options: 'i' };
    const orClause = { $or: [{ version: clause }, { fixVersion: clause }] };
    return operator === '=' ? orClause : { $nor: [orClause] };
  },
  type: (operator, value) => {
    requireEqualityOperator('type', operator);
    return operator === '=' ? { type: value.toLowerCase() } : { type: { $ne: value.toLowerCase() } };
  },
  status: (operator, value, ctx) => {
    requireEqualityOperator('status', operator);
    return lookupClause(operator, 'statusId', ctx.statusIdsByName.get(value.toLowerCase()) ?? []);
  },
  priority: (operator, value, ctx) => {
    requireEqualityOperator('priority', operator);
    return lookupClause(operator, 'priorityId', ctx.priorityIdsByName.get(value.toLowerCase()) ?? []);
  },
  label: (operator, value, ctx) => {
    requireEqualityOperator('label', operator);
    return lookupClause(operator, 'labelIds', ctx.labelIdsByName.get(value.toLowerCase()) ?? []);
  },
  sprint: (operator, value, ctx) => {
    requireEqualityOperator('sprint', operator);
    return lookupClause(operator, 'sprintId', ctx.sprintIdsByName.get(value.toLowerCase()) ?? []);
  },
  epic: (operator, value, ctx) => {
    requireEqualityOperator('epic', operator);
    return lookupClause(operator, 'epicId', ctx.epicIdsByTitle.get(value.toLowerCase()) ?? []);
  },
  project: (operator, value, ctx) => {
    requireEqualityOperator('project', operator);
    return lookupClause(operator, 'projectId', ctx.projectIdsByName.get(value.toLowerCase()) ?? []);
  },
  assignee: (operator, value, ctx) => userLookupClause('assigneeId', operator, value, ctx),
  reporter: (operator, value, ctx) => userLookupClause('reporterId', operator, value, ctx),
  points: (operator, value) => ({ storyPoints: numberComparisonClause(operator, requireNumber('points', value)) }),
  due: (operator, value, ctx) => ({ dueDate: dateComparisonClause(operator, value, ctx) }),
  created: (operator, value, ctx) => ({ createdAt: dateComparisonClause(operator, value, ctx) }),
  updated: (operator, value, ctx) => ({ updatedAt: dateComparisonClause(operator, value, ctx) }),
  completed: (operator, value, ctx) => ({ completedAt: dateComparisonClause(operator, value, ctx) }),
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function textClause(mongoField: string, operator: QueryOperator, value: string): Record<string, unknown> {
  if (operator !== '=' && operator !== '!=') {
    throw new QueryLanguageError(`Field only supports '=' or '!='`, 0);
  }
  const clause = { $regex: escapeRegExp(value), $options: 'i' };
  return operator === '=' ? { [mongoField]: clause } : { [mongoField]: { $not: clause } };
}

function requireNumber(field: string, value: string): number {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new QueryLanguageError(`Field '${field}' expects a number, got '${value}'`, 0);
  }
  return parsed;
}

function userLookupClause(
  mongoField: string,
  operator: QueryOperator,
  value: string,
  ctx: QueryCompileContext,
): Record<string, unknown> {
  requireEqualityOperator(mongoField, operator);
  if (value.toLowerCase() === 'me') {
    return operator === '=' ? { [mongoField]: ctx.currentUserId } : { [mongoField]: { $ne: ctx.currentUserId } };
  }
  const ids = ctx.userIdsByName.get(value.toLowerCase()) ?? [];
  return lookupClause(operator, mongoField, ids);
}

function compileNode(node: QueryNode, ctx: QueryCompileContext): Record<string, unknown> {
  switch (node.kind) {
    case 'and':
      return { $and: [compileNode(node.left, ctx), compileNode(node.right, ctx)] };
    case 'or':
      return { $or: [compileNode(node.left, ctx), compileNode(node.right, ctx)] };
    case 'not':
      return { $nor: [compileNode(node.expr, ctx)] };
    case 'comparison':
      return compileComparison(node, ctx);
  }
}

function compileComparison(node: ComparisonNode, ctx: QueryCompileContext): Record<string, unknown> {
  const handler = FIELD_HANDLERS[node.field];
  if (!handler) {
    throw new QueryLanguageError(
      `Unknown search field '${node.field}'. Supported fields: ${Object.keys(FIELD_HANDLERS).join(', ')}`,
      0,
    );
  }
  return handler(node.operator, node.value, ctx);
}

const SORT_FIELD_MAP: Record<string, string> = {
  created: 'createdAt',
  updated: 'updatedAt',
  completed: 'completedAt',
  due: 'dueDate',
  points: 'storyPoints',
  key: 'key',
  title: 'title',
};

/** Walks the AST once, collecting every distinct `(field, value)` pair that needs a DB name→id lookup before compilation can run — `search.service.ts` uses this to batch-resolve names in one pass per field type instead of one query per node. */
export function collectLookupValues(parsed: ParsedQuery): {
  statuses: Set<string>;
  priorities: Set<string>;
  labels: Set<string>;
  sprints: Set<string>;
  epics: Set<string>;
  projects: Set<string>;
  users: Set<string>;
} {
  const result = {
    statuses: new Set<string>(),
    priorities: new Set<string>(),
    labels: new Set<string>(),
    sprints: new Set<string>(),
    epics: new Set<string>(),
    projects: new Set<string>(),
    users: new Set<string>(),
  };

  function walk(node: QueryNode): void {
    switch (node.kind) {
      case 'and':
      case 'or':
        walk(node.left);
        walk(node.right);
        return;
      case 'not':
        walk(node.expr);
        return;
      case 'comparison': {
        const value = node.value.toLowerCase();
        switch (node.field) {
          case 'status':
            result.statuses.add(value);
            break;
          case 'priority':
            result.priorities.add(value);
            break;
          case 'label':
            result.labels.add(value);
            break;
          case 'sprint':
            result.sprints.add(value);
            break;
          case 'epic':
            result.epics.add(value);
            break;
          case 'project':
            result.projects.add(value);
            break;
          case 'assignee':
          case 'reporter':
            if (value !== 'me') result.users.add(value);
            break;
        }
        return;
      }
    }
  }

  if (parsed.expr) walk(parsed.expr);
  return result;
}

/** Compiles a parsed query into a Mongo `{filter, sort}` pair. Pure and synchronous — every name has already been resolved into `ctx` by the caller. */
export function compileQuery(parsed: ParsedQuery, ctx: QueryCompileContext): CompiledQuery {
  const filter = parsed.expr ? compileNode(parsed.expr, ctx) : {};
  let sort: Record<string, 1 | -1> | null = null;
  if (parsed.orderBy) {
    const mongoField = SORT_FIELD_MAP[parsed.orderBy.field] ?? parsed.orderBy.field;
    const direction: 1 | -1 = parsed.orderBy.direction === 'asc' ? 1 : -1;
    sort = { [mongoField]: direction };
  }
  return { filter, sort };
}
