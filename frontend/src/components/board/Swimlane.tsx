'use client';

import React from 'react';
import { ChevronDown, ChevronRight, User } from 'lucide-react';
import { Avatar, Tooltip } from 'antd';
import type { BoardColumnWithIssues, PopulatedIssue, SwimlanGroupBy } from '@/types/board.types';

interface SwimlaneHeaderProps {
  title: string;
  count: number;
  expanded: boolean;
  onToggle: () => void;
  avatarUrl?: string | null;
  color?: string;
}

export function SwimlaneHeader({
  title,
  count,
  expanded,
  onToggle,
  avatarUrl,
  color,
}: SwimlaneHeaderProps) {
  return (
    <div
      onClick={onToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
        background: 'var(--tf-color-bg-surface-hover)',
        borderBottom: '1px solid var(--tf-color-border)',
        cursor: 'pointer',
        userSelect: 'none',
        fontWeight: 600,
        color: 'var(--tf-color-text-primary)',
        marginTop: 12,
        borderRadius: 4,
      }}
    >
      {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      {avatarUrl !== undefined && (
        <Avatar size={20} src={avatarUrl} style={{ background: '#6366f1', fontSize: 9 }}>
          {title ? title[0] : <User size={10} />}
        </Avatar>
      )}
      {color && (
        <span
          style={{
            display: 'inline-block',
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: color,
          }}
        />
      )}
      <span>{title || 'Unassigned / None'}</span>
      <span
        style={{
          fontSize: 11,
          color: 'var(--tf-color-text-secondary)',
          background: 'var(--tf-color-bg-surface)',
          padding: '2px 6px',
          borderRadius: 10,
          border: '1px solid var(--tf-color-border)',
        }}
      >
        {count}
      </span>
    </div>
  );
}

export function groupIssuesBySwimlane(
  columns: BoardColumnWithIssues[],
  groupBy: SwimlanGroupBy,
): Array<{
  id: string;
  title: string;
  avatarUrl?: string | null;
  color?: string;
  issueCount: number;
  columns: BoardColumnWithIssues[];
}> {
  if (groupBy === 'none') {
    return [
      {
        id: 'default',
        title: 'Issues',
        issueCount: columns.reduce((acc, c) => acc + c.issues.length, 0),
        columns,
      },
    ];
  }

  const groupsMap = new Map<
    string,
    {
      title: string;
      avatarUrl?: string | null;
      color?: string;
      issuesMap: Map<string, typeof columns[0]['issues']>;
    }
  >();

  // Initialize group containers
  const getGroupKeyAndData = (issue: PopulatedIssue): { key: string; title: string; avatarUrl?: string | null; color?: string } => {
    if (groupBy === 'assignee') {
      const assignee = issue.assigneeId;
      return assignee
        ? {
            key: assignee._id,
            title: `${assignee.firstName} ${assignee.lastName}`,
            avatarUrl: assignee.avatarUrl,
          }
        : { key: 'unassigned', title: 'Unassigned' };
    }

    if (groupBy === 'priority') {
      const priority = typeof issue.priorityId === 'object' ? issue.priorityId : null;
      return priority
        ? { key: priority._id, title: priority.name, color: priority.color }
        : { key: 'none', title: 'No Priority' };
    }

    if (groupBy === 'epic') {
      // Epics are issues of type 'epic', or parent epic refs
      return issue.epicId
        ? { key: issue.epicId, title: `Epic: ${issue.epicId}` }
        : { key: 'none', title: 'No Epic' };
    }

    if (groupBy === 'label') {
      const label = issue.labels?.[0];
      return label
        ? { key: label._id, title: label.name, color: label.color }
        : { key: 'none', title: 'No Labels' };
    }

    return { key: 'none', title: 'None' };
  };

  // Traverse all columns and issues to build group mappings
  columns.forEach((col) => {
    col.issues.forEach((issueItem) => {
      const { key, title, avatarUrl, color } = getGroupKeyAndData(issueItem.issue);
      if (!groupsMap.has(key)) {
        groupsMap.set(key, { title, avatarUrl, color, issuesMap: new Map() });
      }
      const groupData = groupsMap.get(key)!;
      if (!groupData.issuesMap.has(col.id)) {
        groupData.issuesMap.set(col.id, []);
      }
      groupData.issuesMap.get(col.id)!.push(issueItem);
    });
  });

  // Convert groups map to array of swimlanes with partitioned columns
  const result: ReturnType<typeof groupIssuesBySwimlane> = [];
  groupsMap.forEach((groupData, key) => {
    let issueCount = 0;
    const groupedCols = columns.map((col) => {
      const colIssues = groupData.issuesMap.get(col.id) ?? [];
      issueCount += colIssues.length;
      return {
        ...col,
        issues: colIssues,
      };
    });

    result.push({
      id: key,
      title: groupData.title,
      avatarUrl: groupData.avatarUrl,
      color: groupData.color,
      issueCount,
      columns: groupedCols,
    });
  });

  // Sort groups alphabetically by title
  result.sort((a, b) => {
    if (a.id === 'unassigned' || a.id === 'none') return 1;
    if (b.id === 'unassigned' || b.id === 'none') return -1;
    return a.title.localeCompare(b.title);
  });

  return result;
}
