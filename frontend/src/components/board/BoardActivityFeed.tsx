'use client';

import React from 'react';
import { Avatar, Timeline, Skeleton, Empty } from 'antd';
import { Clock } from 'lucide-react';
import type { BoardActivity } from '@/types/board.types';

interface BoardActivityFeedProps {
  activities: BoardActivity[];
  loading?: boolean;
}

function formatAction(action: string, metadata: Record<string, unknown>): string {
  const labels: Record<string, string> = {
    board_created: 'created this board',
    board_updated: 'updated the board',
    board_archived: 'archived the board',
    board_restored: 'restored the board',
    board_duplicated: `duplicated the board`,
    column_created: `created column "${metadata.name ?? ''}"`,
    column_updated: `updated column`,
    column_deleted: `deleted column "${metadata.name ?? ''}"`,
    column_archived: `archived column "${metadata.name ?? ''}"`,
    column_reordered: 'reordered columns',
    issue_moved: `moved an issue`,
    issue_reordered: 'reordered issues',
    issue_added_to_board: 'added an issue to the board',
    issue_removed_from_board: 'removed an issue from the board',
    wip_limit_changed: `changed WIP limit from ${metadata.oldLimit ?? '∞'} to ${metadata.newLimit ?? '∞'}`,
  };
  return labels[action] ?? action.replace(/_/g, ' ');
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function BoardActivityFeed({ activities, loading = false }: BoardActivityFeedProps) {
  if (loading) {
    return (
      <div style={{ padding: 16 }}>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} avatar active paragraph={{ rows: 1 }} />
        ))}
      </div>
    );
  }

  if (!activities.length) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description="No activity yet"
        style={{ margin: '32px 0' }}
      />
    );
  }

  const items = activities.map((act) => ({
    key: act.id,
    dot: act.actor ? (
      <Avatar
        size={20}
        src={act.actor.avatarUrl}
        style={{ background: '#6366f1', fontSize: 9 }}
      >
        {act.actor.firstName[0]}
      </Avatar>
    ) : (
      <Clock size={14} style={{ color: '#64748b' }} />
    ),
    children: (
      <div className="board-activity__item">
        <span className="board-activity__actor">
          {act.actor ? `${act.actor.firstName} ${act.actor.lastName}` : 'System'}
        </span>{' '}
        <span className="board-activity__label">
          {formatAction(act.action, act.metadata)}
        </span>
        <span className="board-activity__time">{timeAgo(act.createdAt)}</span>
      </div>
    ),
  }));

  return (
    <div className="board-activity">
      <Timeline items={items} />
    </div>
  );
}
