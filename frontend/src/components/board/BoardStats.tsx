'use client';

import React from 'react';
import { Statistic, Skeleton } from 'antd';
import {
  Activity,
  CheckCircle2,
  AlertOctagon,
  Layers,
  TrendingUp,
} from 'lucide-react';
import type { BoardStats } from '@/types/board.types';

interface BoardStatsProps {
  stats: BoardStats | undefined;
  loading?: boolean;
}

export default function BoardStatsBar({ stats, loading = false }: BoardStatsProps) {
  const cards = [
    {
      key: 'active',
      label: 'Active',
      value: stats?.activeIssues ?? 0,
      icon: <Activity size={16} />,
      color: '#3b82f6',
    },
    {
      key: 'completed',
      label: 'Completed',
      value: stats?.completedIssues ?? 0,
      icon: <CheckCircle2 size={16} />,
      color: '#10b981',
    },
    {
      key: 'blocked',
      label: 'Blocked',
      value: stats?.blockedIssues ?? 0,
      icon: <AlertOctagon size={16} />,
      color: '#ef4444',
    },
    {
      key: 'total',
      label: 'Total Issues',
      value: stats?.totalIssues ?? 0,
      icon: <Layers size={16} />,
      color: '#8b5cf6',
    },
    {
      key: 'columns',
      label: 'Columns',
      value: stats?.columnsCount ?? 0,
      icon: <TrendingUp size={16} />,
      color: '#f59e0b',
    },
  ];

  if (loading) {
    return (
      <div className="board-stats">
        {cards.map((c) => (
          <div key={c.key} className="board-stats__card">
            <Skeleton.Input active size="small" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="board-stats">
      {cards.map((card) => (
        <div key={card.key} className="board-stats__card">
          <div className="board-stats__icon" style={{ color: card.color }}>
            {card.icon}
          </div>
          <Statistic
            value={card.value}
            valueStyle={{ fontSize: 20, fontWeight: 700, color: '#f1f5f9' }}
            title={<span className="board-stats__label">{card.label}</span>}
          />
        </div>
      ))}
    </div>
  );
}
