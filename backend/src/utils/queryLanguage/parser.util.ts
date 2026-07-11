import type { ComparisonNode, OrderByClause, ParsedQuery, QueryNode, QueryOperator } from '@/utils/queryLanguage/ast.types';
import { QueryLanguageError, tokenize, type Token } from '@/utils/queryLanguage/tokenizer.util';

/**
 * Recursive-descent parser, precedence low → high: `OR` < `AND` < `NOT` <
 * comparison/parenthesized group — the same precedence every boolean
 * query language (SQL `WHERE`, JQL) uses, so `a = 1 OR b = 2 AND c = 3`
 * parses as `a = 1 OR (b = 2 AND c = 3)` rather than left-to-right.
 * `ORDER BY` is parsed last, outside the boolean expression entirely — it
 * isn't part of the filter tree, it's a sibling instruction.
 */
class Parser {
  private position = 0;

  constructor(private readonly tokens: Token[]) {}

  private peek(): Token {
    return this.tokens[this.position]!;
  }

  private advance(): Token {
    const token = this.tokens[this.position]!;
    this.position += 1;
    return token;
  }

  private expect(type: Token['type']): Token {
    const token = this.peek();
    if (token.type !== type) {
      throw new QueryLanguageError(
        `Expected ${type} but found '${token.value || token.type}' at position ${token.position}`,
        token.position,
      );
    }
    return this.advance();
  }

  parse(): ParsedQuery {
    const expr = this.peek().type === 'ORDER' || this.peek().type === 'EOF' ? null : this.parseOr();
    const orderBy = this.parseOptionalOrderBy();
    this.expect('EOF');
    return { expr, orderBy };
  }

  private parseOr(): QueryNode {
    let left = this.parseAnd();
    while (this.peek().type === 'OR') {
      this.advance();
      const right = this.parseAnd();
      left = { kind: 'or', left, right };
    }
    return left;
  }

  private parseAnd(): QueryNode {
    let left = this.parseNot();
    while (this.peek().type === 'AND') {
      this.advance();
      const right = this.parseNot();
      left = { kind: 'and', left, right };
    }
    return left;
  }

  private parseNot(): QueryNode {
    if (this.peek().type === 'NOT') {
      this.advance();
      return { kind: 'not', expr: this.parseNot() };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): QueryNode {
    if (this.peek().type === 'LPAREN') {
      this.advance();
      const expr = this.parseOr();
      this.expect('RPAREN');
      return expr;
    }
    return this.parseComparison();
  }

  private parseComparison(): ComparisonNode {
    const fieldToken = this.expect('IDENT');
    const opToken = this.peek();
    if (opToken.type !== 'OP') {
      throw new QueryLanguageError(
        `Expected a comparison operator (=, !=, >, <, >=, <=) after '${fieldToken.value}' at position ${opToken.position}`,
        opToken.position,
      );
    }
    this.advance();

    const valueToken = this.peek();
    let value: string;
    if (valueToken.type === 'STRING' || valueToken.type === 'IDENT' || valueToken.type === 'NUMBER') {
      value = this.advance().value;
    } else {
      throw new QueryLanguageError(
        `Expected a value after '${fieldToken.value} ${opToken.value}' at position ${valueToken.position}`,
        valueToken.position,
      );
    }

    return {
      kind: 'comparison',
      field: fieldToken.value.toLowerCase(),
      operator: opToken.value as QueryOperator,
      value,
    };
  }

  private parseOptionalOrderBy(): OrderByClause | null {
    if (this.peek().type !== 'ORDER') return null;
    this.advance();
    this.expect('BY');
    const field = this.expect('IDENT').value.toLowerCase();
    let direction: 'asc' | 'desc' = 'asc';
    if (this.peek().type === 'ASC') {
      this.advance();
    } else if (this.peek().type === 'DESC') {
      this.advance();
      direction = 'desc';
    }
    return { field, direction };
  }
}

/** Parses a Query Language string into an AST. Throws `QueryLanguageError` (with a `position` for UI underlining) on malformed input — never silently drops or reinterprets an invalid clause. */
export function parseQuery(source: string): ParsedQuery {
  const tokens = tokenize(source);
  return new Parser(tokens).parse();
}
