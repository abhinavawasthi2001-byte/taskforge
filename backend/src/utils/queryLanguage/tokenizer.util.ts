/**
 * Lexer for the Query Language (`status = "Done" AND priority = High`).
 * Deliberately tiny and hand-written rather than a parser-generator
 * dependency — the grammar is small and fixed (comparisons joined by
 * AND/OR/NOT, an optional trailing ORDER BY), and a hand-written
 * tokenizer/parser pair is easier for a future contributor to extend
 * with one more field or operator than a generated one.
 */
export type TokenType =
  | 'IDENT'
  | 'STRING'
  | 'NUMBER'
  | 'OP'
  | 'LPAREN'
  | 'RPAREN'
  | 'AND'
  | 'OR'
  | 'NOT'
  | 'ORDER'
  | 'BY'
  | 'ASC'
  | 'DESC'
  | 'EOF';

export interface Token {
  type: TokenType;
  value: string;
  position: number;
}

const KEYWORDS: Record<string, TokenType> = {
  and: 'AND',
  or: 'OR',
  not: 'NOT',
  order: 'ORDER',
  by: 'BY',
  asc: 'ASC',
  desc: 'DESC',
};

const OPERATOR_CHARS = new Set(['=', '!', '>', '<']);

export class QueryLanguageError extends Error {
  constructor(
    message: string,
    public readonly position: number,
  ) {
    super(message);
    this.name = 'QueryLanguageError';
  }
}

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < source.length) {
    const char = source[i]!;

    if (/\s/.test(char)) {
      i += 1;
      continue;
    }

    if (char === '(') {
      tokens.push({ type: 'LPAREN', value: '(', position: i });
      i += 1;
      continue;
    }
    if (char === ')') {
      tokens.push({ type: 'RPAREN', value: ')', position: i });
      i += 1;
      continue;
    }

    if (char === '"' || char === "'") {
      const quote = char;
      const start = i;
      i += 1;
      let value = '';
      while (i < source.length && source[i] !== quote) {
        value += source[i];
        i += 1;
      }
      if (i >= source.length) {
        throw new QueryLanguageError(`Unterminated string starting at position ${start}`, start);
      }
      i += 1; // closing quote
      tokens.push({ type: 'STRING', value, position: start });
      continue;
    }

    if (OPERATOR_CHARS.has(char)) {
      const start = i;
      let op = char;
      i += 1;
      if (i < source.length && source[i] === '=') {
        op += '=';
        i += 1;
      }
      if (op === '!' ) {
        throw new QueryLanguageError(`Unexpected character '!' at position ${start}`, start);
      }
      tokens.push({ type: 'OP', value: op, position: start });
      continue;
    }

    if (/[A-Za-z0-9_.]/.test(char)) {
      const start = i;
      let value = '';
      while (i < source.length && /[A-Za-z0-9_.]/.test(source[i]!)) {
        value += source[i];
        i += 1;
      }
      const lower = value.toLowerCase();
      if (lower in KEYWORDS) {
        tokens.push({ type: KEYWORDS[lower]!, value, position: start });
      } else if (/^-?\d+(\.\d+)?$/.test(value)) {
        tokens.push({ type: 'NUMBER', value, position: start });
      } else {
        tokens.push({ type: 'IDENT', value, position: start });
      }
      continue;
    }

    throw new QueryLanguageError(`Unexpected character '${char}' at position ${i}`, i);
  }

  tokens.push({ type: 'EOF', value: '', position: source.length });
  return tokens;
}
