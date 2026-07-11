'use client';

import { Checkbox, Flex, Typography } from 'antd';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import type { SprintGoal } from '@/types/sprint.types';

interface SprintGoalsListProps {
  goals: SprintGoal[];
  canManage: boolean;
  onCreate: (text: string) => Promise<void>;
  onToggle: (goalId: string, isCompleted: boolean) => Promise<void>;
  onDelete: (goalId: string) => Promise<void>;
}

/** The spec's "Multiple Goals" — `Sprint.goal` is the single quick-glance line shown in the header; this list tracks several discrete, individually-completable goals. */
export function SprintGoalsList({ goals, canManage, onCreate, onToggle, onDelete }: SprintGoalsListProps) {
  const [text, setText] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!text.trim()) return;
    setCreating(true);
    try {
      await onCreate(text.trim());
      setText('');
    } finally {
      setCreating(false);
    }
  };

  const completedCount = goals.filter((g) => g.isCompleted).length;

  return (
    <Flex vertical gap={10}>
      {goals.length > 0 && (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {completedCount}/{goals.length} completed
        </Typography.Text>
      )}

      {goals.length === 0 ? (
        <EmptyState description="No goals yet" />
      ) : (
        <Flex vertical gap={6}>
          {goals.map((goal) => (
            <Flex key={goal.id} align="center" gap={8}>
              <Checkbox
                checked={goal.isCompleted}
                disabled={!canManage}
                onChange={(event) => onToggle(goal.id, event.target.checked)}
              />
              <Typography.Text
                style={{
                  flex: 1,
                  fontSize: 13.5,
                  textDecoration: goal.isCompleted ? 'line-through' : undefined,
                  color: goal.isCompleted ? 'var(--tf-color-text-tertiary)' : undefined,
                }}
              >
                {goal.text}
              </Typography.Text>
              {canManage && (
                <Button
                  type="text"
                  size="small"
                  icon={<X size={12} />}
                  onClick={() => onDelete(goal.id)}
                  aria-label="Delete goal"
                />
              )}
            </Flex>
          ))}
        </Flex>
      )}

      {canManage && (
        <Flex gap={8}>
          <Input
            placeholder="Add a goal"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onPressEnter={handleCreate}
          />
          <Button icon={<Plus size={14} />} loading={creating} onClick={handleCreate}>
            Add
          </Button>
        </Flex>
      )}
    </Flex>
  );
}
