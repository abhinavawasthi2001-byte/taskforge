'use client';

import { useQuery } from '@tanstack/react-query';
import { Timeline, Typography, Space, Flex, Card } from 'antd';
import { User, MessageSquare, Tag as TagIcon, Play, AlertCircle, RefreshCw, Paperclip } from 'lucide-react';

import { useIssueActivity, useIssueHistory } from '@/hooks/useIssues';
import { Avatar } from '@/components/ui/Avatar';

interface ActivityTimelineProps {
  issueId: string;
}

interface TimelineItem {
  id: string;
  type: 'activity' | 'history';
  date: Date;
  actor: { firstName: string; lastName: string; username: string; avatarUrl: string | null } | null;
  content: React.ReactNode;
  icon: React.ReactNode;
}

export function ActivityTimeline({ issueId }: ActivityTimelineProps) {
  const { data: activities = [], isLoading: loadingActivities } = useIssueActivity(issueId);
  const { data: histories = [], isLoading: loadingHistories } = useIssueHistory(issueId);

  if (loadingActivities || loadingHistories) {
    return <Typography.Text type="secondary">Loading timeline history…</Typography.Text>;
  }

  // Combine and map
  const items: TimelineItem[] = [];

  activities.forEach((act) => {
    let icon = <MessageSquare size={12} style={{ color: '#1890ff' }} />;
    let descText = act.action;

    if (act.action.includes('comment')) {
      icon = <MessageSquare size={12} style={{ color: '#52c41a' }} />;
      descText = 'added a comment';
    } else if (act.action.includes('attachment')) {
      icon = <Paperclip size={12} style={{ color: '#fa8c16' }} />;
      descText = 'uploaded an attachment';
    } else if (act.action.includes('time') || act.action.includes('timer')) {
      icon = <Play size={12} style={{ color: '#722ed1' }} />;
      descText = 'logged time spent';
    }

    items.push({
      id: act.id,
      type: 'activity',
      date: new Date(act.createdAt),
      actor: act.actor,
      content: <Typography.Text style={{ fontSize: 13 }}>{descText}</Typography.Text>,
      icon,
    });
  });

  histories.forEach((hist) => {
    const fieldName = hist.field.charAt(0).toUpperCase() + hist.field.slice(1);
    
    // Format pretty labels if we have them
    const oldVal = hist.oldValueLabel || hist.oldValue || 'None';
    const newVal = hist.newValueLabel || hist.newValue || 'None';

    items.push({
      id: hist.id,
      type: 'history',
      date: new Date(hist.createdAt),
      actor: hist.actor,
      content: (
        <Typography.Text style={{ fontSize: 13 }}>
          updated <b>{fieldName}</b> from <span style={{ textDecoration: 'line-through', color: '#8c8c8c' }}>{String(oldVal)}</span> to <b>{String(newVal)}</b>
        </Typography.Text>
      ),
      icon: <RefreshCw size={12} style={{ color: '#13c2c2' }} />,
    });
  });

  // Sort chronologically descending (newest first)
  items.sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <div style={{ padding: '8px 0' }}>
      {items.length > 0 ? (
        <Timeline
          mode="left"
          items={items.map((item) => ({
            dot: (
              <div
                style={{
                  background: '#f5f5f5',
                  padding: 4,
                  borderRadius: '50%',
                  border: '1px solid var(--tf-border-color, #d9d9d9)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {item.icon}
              </div>
            ),
            children: (
              <div style={{ marginBottom: 12 }}>
                <Flex align="center" gap={8} style={{ marginBottom: 4 }}>
                  <Avatar src={item.actor?.avatarUrl} size="small">
                    {item.actor?.firstName?.[0] || '?'}
                  </Avatar>
                  <Typography.Text strong style={{ fontSize: 12 }}>
                    {item.actor ? `${item.actor.firstName} ${item.actor.lastName}` : 'System'}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                    {item.date.toLocaleString()}
                  </Typography.Text>
                </Flex>
                <div style={{ paddingLeft: 28 }}>{item.content}</div>
              </div>
            ),
          }))}
        />
      ) : (
        <Typography.Text type="secondary" style={{ fontStyle: 'italic', display: 'block', padding: '12px 0' }}>
          No timeline activity logged yet.
        </Typography.Text>
      )}
    </div>
  );
}
