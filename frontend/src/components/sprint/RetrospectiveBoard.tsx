'use client';

import { Checkbox, Col, Flex, Row, Typography } from 'antd';
import { Plus, ThumbsUp, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { UserAvatar } from '@/components/issue/UserAvatar';
import type { RetrospectiveItemCategory, SprintRetrospective } from '@/types/sprint.types';

const COLUMNS: Array<{ key: RetrospectiveItemCategory; title: string; placeholder: string }> = [
  { key: 'went_well', title: 'Went Well', placeholder: 'What went well?' },
  { key: 'needs_improvement', title: 'Needs Improvement', placeholder: 'What could improve?' },
  { key: 'action_item', title: 'Action Items', placeholder: 'What should we do next?' },
];

interface RetrospectiveBoardProps {
  retrospective: SprintRetrospective;
  canManage: boolean;
  onToggleAnonymous: (isAnonymous: boolean) => Promise<void>;
  onAddItem: (category: RetrospectiveItemCategory, text: string) => Promise<void>;
  onRemoveItem: (itemId: string) => Promise<void>;
  onToggleActionDone: (itemId: string, isActionDone: boolean) => Promise<void>;
  onToggleVote: (itemId: string) => Promise<void>;
}

function ColumnComposer({
  placeholder,
  onSubmit,
}: {
  placeholder: string;
  onSubmit: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit(text.trim());
      setText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex gap={6}>
      <Input placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} onPressEnter={handleSubmit} />
      <Button icon={<Plus size={14} />} loading={submitting} onClick={handleSubmit} />
    </Flex>
  );
}

/** Went Well / Needs Improvement / Action Items — one retrospective per sprint, items voted on by any project member. */
export function RetrospectiveBoard({
  retrospective,
  canManage,
  onToggleAnonymous,
  onAddItem,
  onRemoveItem,
  onToggleActionDone,
  onToggleVote,
}: RetrospectiveBoardProps) {
  return (
    <Flex vertical gap={16}>
      {canManage && (
        <Flex align="center" gap={8}>
          <Switch checked={retrospective.isAnonymous} onChange={onToggleAnonymous} />
          <Typography.Text style={{ fontSize: 13 }}>Anonymous mode</Typography.Text>
        </Flex>
      )}

      <Row gutter={[16, 16]}>
        {COLUMNS.map((column) => {
          const items = retrospective.items.filter((item) => item.category === column.key);
          return (
            <Col key={column.key} xs={24} md={8}>
              <DashboardCard title={column.title}>
                <Flex vertical gap={10}>
                  <ColumnComposer
                    placeholder={column.placeholder}
                    onSubmit={(text) => onAddItem(column.key, text)}
                  />
                  {items.length === 0 ? (
                    <EmptyState description="Nothing here yet" />
                  ) : (
                    <Flex vertical gap={8}>
                      {items.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            border: '1px solid var(--tf-color-border)',
                            borderRadius: 'var(--tf-radius-control)',
                            padding: 10,
                          }}
                        >
                          <Flex align="flex-start" gap={8}>
                            {column.key === 'action_item' && (
                              <Checkbox
                                checked={item.isActionDone}
                                onChange={(e) => onToggleActionDone(item.id, e.target.checked)}
                              />
                            )}
                            <Typography.Text
                              style={{
                                flex: 1,
                                fontSize: 13,
                                textDecoration: item.isActionDone ? 'line-through' : undefined,
                              }}
                            >
                              {item.text}
                            </Typography.Text>
                            <Button
                              type="text"
                              size="small"
                              icon={<Trash2 size={12} />}
                              onClick={() => onRemoveItem(item.id)}
                              aria-label="Delete item"
                            />
                          </Flex>
                          <Flex align="center" justify="space-between" style={{ marginTop: 6 }}>
                            {item.author ? (
                              <UserAvatar user={item.author} size={20} />
                            ) : (
                              <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                Anonymous
                              </Typography.Text>
                            )}
                            <Button
                              type={item.hasVoted ? 'primary' : 'text'}
                              size="small"
                              icon={<ThumbsUp size={12} />}
                              onClick={() => onToggleVote(item.id)}
                            >
                              {item.voteCount}
                            </Button>
                          </Flex>
                        </div>
                      ))}
                    </Flex>
                  )}
                </Flex>
              </DashboardCard>
            </Col>
          );
        })}
      </Row>
    </Flex>
  );
}
