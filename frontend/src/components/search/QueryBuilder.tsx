'use client';

import { Flex, Radio, Typography } from 'antd';
import { Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';

type Combinator = 'AND' | 'OR';

interface ConditionRow {
  id: string;
  field: string;
  operator: string;
  value: string;
}

const LOOKUP_FIELDS = ['status', 'priority', 'label', 'type', 'sprint', 'epic', 'project', 'assignee', 'reporter'];
const TEXT_FIELDS = ['key', 'title', 'description', 'version'];
const NUMBER_FIELDS = ['points'];
const DATE_FIELDS = ['due', 'created', 'updated', 'completed'];

const FIELD_OPTIONS = [
  { value: 'title', label: 'Title' },
  { value: 'key', label: 'Issue Key' },
  { value: 'description', label: 'Description' },
  { value: 'status', label: 'Status' },
  { value: 'priority', label: 'Priority' },
  { value: 'label', label: 'Label' },
  { value: 'type', label: 'Issue Type' },
  { value: 'assignee', label: 'Assignee' },
  { value: 'reporter', label: 'Reporter' },
  { value: 'sprint', label: 'Sprint' },
  { value: 'epic', label: 'Epic' },
  { value: 'project', label: 'Project' },
  { value: 'version', label: 'Version' },
  { value: 'points', label: 'Story Points' },
  { value: 'due', label: 'Due Date' },
  { value: 'created', label: 'Created Date' },
  { value: 'updated', label: 'Updated Date' },
  { value: 'completed', label: 'Completed Date' },
];

const DATE_QUICK_VALUES = ['Today', 'Yesterday', 'ThisWeek', 'LastWeek', 'ThisMonth', 'LastMonth'];

function operatorsFor(field: string): string[] {
  if (NUMBER_FIELDS.includes(field) || DATE_FIELDS.includes(field)) {
    return ['=', '!=', '>', '<', '>=', '<='];
  }
  return ['=', '!='];
}

function quoteIfNeeded(value: string): string {
  return /\s/.test(value) ? `"${value.replace(/"/g, '\\"')}"` : value;
}

function rowsToQueryString(rows: ConditionRow[], combinator: Combinator): string {
  return rows
    .filter((row) => row.value.trim().length > 0)
    .map((row) => `${row.field} ${row.operator} ${quoteIfNeeded(row.value.trim())}`)
    .join(` ${combinator} `);
}

/** Best-effort parse of a FLAT (single combinator, no NOT/parens) query string back into rows — returns `null` when the string is too structurally rich for the visual builder (nested groups, NOT, mixed AND+OR), in which case the caller falls back to raw text editing. */
function tryParseFlatQuery(source: string): { rows: ConditionRow[]; combinator: Combinator } | null {
  const trimmed = source.trim();
  if (!trimmed) return { rows: [], combinator: 'AND' };
  if (/[()]/.test(trimmed) || /\bNOT\b/i.test(trimmed)) return null;
  if (/\bAND\b/i.test(trimmed) && /\bOR\b/i.test(trimmed)) return null;

  const combinator: Combinator = /\bOR\b/i.test(trimmed) ? 'OR' : 'AND';
  const segments = trimmed.split(new RegExp(`\\s+${combinator}\\s+`, 'i'));
  const rows: ConditionRow[] = [];

  for (const segment of segments) {
    const match = segment.trim().match(/^([\w.]+)\s*(=|!=|>=|<=|>|<)\s*(.+)$/);
    if (!match) return null;
    const [, field, operator, rawValue] = match;
    const value = rawValue!.trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    rows.push({ id: `${rows.length}-${field}`, field: field!.toLowerCase(), operator: operator!, value });
  }

  return { rows, combinator };
}

interface QueryBuilderProps {
  value: string;
  onChange: (queryString: string) => void;
}

/**
 * Basic mode: a FLAT list of conditions joined by one combinator (AND or
 * OR) — a deliberate simplification of the query language's full
 * AND/OR/NOT/nested-parens grammar, which stays available via Advanced
 * mode's raw text input for power users. Most real filtering needs ("my
 * high-priority bugs in this sprint") ARE flat AND chains, so this covers
 * the common case with a form instead of syntax, while never blocking the
 * full grammar entirely.
 */
export function QueryBuilder({ value, onChange }: QueryBuilderProps) {
  const parsedFlat = useMemo(() => tryParseFlatQuery(value), [value]);
  const [mode, setMode] = useState<'basic' | 'advanced'>(parsedFlat ? 'basic' : 'advanced');

  const rows = parsedFlat?.rows ?? [];
  const combinator = parsedFlat?.combinator ?? 'AND';

  const emit = (nextRows: ConditionRow[], nextCombinator: Combinator) => {
    onChange(rowsToQueryString(nextRows, nextCombinator));
  };

  const handleAddRow = () => {
    emit([...rows, { id: `row-${Date.now()}`, field: 'status', operator: '=', value: '' }], combinator);
  };

  const handleUpdateRow = (id: string, patch: Partial<ConditionRow>) => {
    emit(
      rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
      combinator,
    );
  };

  const handleRemoveRow = (id: string) => {
    emit(
      rows.filter((row) => row.id !== id),
      combinator,
    );
  };

  return (
    <Flex vertical gap={12}>
      <Flex align="center" justify="space-between">
        <Radio.Group
          value={mode}
          onChange={(event) => setMode(event.target.value)}
          optionType="button"
          size="small"
          options={[
            { label: 'Builder', value: 'basic', disabled: parsedFlat === null },
            { label: 'Query Language', value: 'advanced' },
          ]}
        />
        {parsedFlat === null && (
          <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
            This query uses NOT/parentheses/mixed AND+OR — edit as text.
          </Typography.Text>
        )}
      </Flex>

      {mode === 'basic' ? (
        <Flex vertical gap={8}>
          {rows.map((row, index) => (
            <Flex key={row.id} align="center" gap={8}>
              {index > 0 && (
                <Typography.Text type="secondary" style={{ fontSize: 12, width: 32 }}>
                  {combinator}
                </Typography.Text>
              )}
              <Select
                value={row.field}
                onChange={(field) =>
                  handleUpdateRow(row.id, { field, operator: operatorsFor(field)[0] ?? '=' })
                }
                options={FIELD_OPTIONS}
                style={{ width: 150 }}
              />
              <Select
                value={row.operator}
                onChange={(operator) => handleUpdateRow(row.id, { operator })}
                options={operatorsFor(row.field).map((op) => ({ value: op, label: op }))}
                style={{ width: 80 }}
              />
              {DATE_FIELDS.includes(row.field) ? (
                <Select
                  value={row.value || undefined}
                  onChange={(next) => handleUpdateRow(row.id, { value: next ?? '' })}
                  options={DATE_QUICK_VALUES.map((v) => ({ value: v, label: v }))}
                  placeholder="e.g. Today"
                  style={{ flex: 1 }}
                  allowClear
                />
              ) : (
                <Input
                  value={row.value}
                  onChange={(event) => handleUpdateRow(row.id, { value: event.target.value })}
                  placeholder={
                    row.field === 'assignee' || row.field === 'reporter'
                      ? 'Me, or a name'
                      : LOOKUP_FIELDS.includes(row.field)
                        ? 'Value'
                        : TEXT_FIELDS.includes(row.field)
                          ? 'Text to match'
                          : 'Value'
                  }
                  style={{ flex: 1 }}
                />
              )}
              <Button
                type="text"
                size="small"
                icon={<X size={13} />}
                onClick={() => handleRemoveRow(row.id)}
                aria-label="Remove condition"
              />
            </Flex>
          ))}
          <Flex gap={8} align="center">
            <Button size="small" icon={<Plus size={13} />} onClick={handleAddRow}>
              Add condition
            </Button>
            {rows.length > 1 && (
              <Radio.Group
                size="small"
                value={combinator}
                onChange={(event) => emit(rows, event.target.value)}
                optionType="button"
                options={[
                  { label: 'Match ALL (AND)', value: 'AND' },
                  { label: 'Match ANY (OR)', value: 'OR' },
                ]}
              />
            )}
          </Flex>
        </Flex>
      ) : (
        <TextArea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={3}
          placeholder='status = "Done" AND priority = High order by updated desc'
          style={{ fontFamily: 'var(--tf-font-mono, monospace)', fontSize: 13 }}
        />
      )}
    </Flex>
  );
}
