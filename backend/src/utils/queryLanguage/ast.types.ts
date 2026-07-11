/**
 * AST shape produced by `parser.util.ts` and consumed by `compiler.util.ts`.
 * Kept as a small, closed set of node types rather than one generic
 * `{type, ...}` blob so the compiler's `switch` is exhaustively
 * type-checked — adding a new node type is a compile error everywhere
 * it isn't handled yet, not a silent runtime gap.
 */
export type QueryOperator = '=' | '!=' | '>' | '<' | '>=' | '<=';

export interface ComparisonNode {
  kind: 'comparison';
  field: string;
  operator: QueryOperator;
  value: string;
}

export interface NotNode {
  kind: 'not';
  expr: QueryNode;
}

export interface LogicalNode {
  kind: 'and' | 'or';
  left: QueryNode;
  right: QueryNode;
}

export type QueryNode = ComparisonNode | NotNode | LogicalNode;

export interface OrderByClause {
  field: string;
  direction: 'asc' | 'desc';
}

export interface ParsedQuery {
  /** `null` for an empty query string (e.g. just `order by updated desc`, or genuinely blank — matches everything). */
  expr: QueryNode | null;
  orderBy: OrderByClause | null;
}
