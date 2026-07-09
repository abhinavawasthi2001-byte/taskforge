'use client';

import { Flex, Typography } from 'antd';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { Progress } from '@/components/ui/Progress';
import { useIssueChecklists } from '@/hooks/useIssueChecklists';
import { issueApi } from '@/services/issue.service';

interface ChecklistPanelProps {
  issueId: string;
}

/** "Nested Checklist" (spec) — one level, via `parentItemId`, matching `IssueChecklist`'s own doc comment. */
export function ChecklistPanel({ issueId }: ChecklistPanelProps) {
  const { data: checklists, refetch } = useIssueChecklists(issueId);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [newItemText, setNewItemText] = useState<Record<string, string>>({});

  const createChecklist = async () => {
    if (!newChecklistTitle.trim()) return;
    await issueApi.createChecklist(issueId, { title: newChecklistTitle.trim() });
    setNewChecklistTitle('');
    refetch();
  };

  const addItem = async (checklistId: string) => {
    const text = newItemText[checklistId]?.trim();
    if (!text) return;
    await issueApi.addChecklistItem(checklistId, { text });
    setNewItemText((previous) => ({ ...previous, [checklistId]: '' }));
    refetch();
  };

  return (
    <Flex vertical gap={16}>
      {(checklists ?? []).length === 0 && <EmptyState description="No checklists yet" />}

      {(checklists ?? []).map((checklist) => (
        <Flex
          vertical
          gap={8}
          key={checklist.id}
          style={{ border: '1px solid var(--tf-color-border)', borderRadius: 8, padding: 12 }}
        >
          <Flex align="center" justify="space-between">
            <Typography.Text strong style={{ fontSize: 13.5 }}>
              {checklist.title}
            </Typography.Text>
            <Popconfirm
              title="Delete this checklist?"
              onConfirm={async () => {
                await issueApi.deleteChecklist(checklist.id);
                refetch();
              }}
            >
              <Button type="text" size="small" icon={<Trash2 size={13} />} />
            </Popconfirm>
          </Flex>

          <Progress
            percent={
              checklist.totalCount === 0
                ? 0
                : Math.round((checklist.doneCount / checklist.totalCount) * 100)
            }
            size="small"
            format={() => `${checklist.doneCount}/${checklist.totalCount}`}
          />

          <Flex vertical gap={4}>
            {checklist.items
              .filter((item) => !item.parentItemId)
              .map((item) => (
                <Flex key={item.id} align="center" gap={8}>
                  <Checkbox
                    checked={item.isDone}
                    onChange={async (event) => {
                      await issueApi.updateChecklistItem(checklist.id, item.id, {
                        isDone: event.target.checked,
                      });
                      refetch();
                    }}
                  />
                  <Typography.Text
                    style={{
                      fontSize: 13,
                      flex: 1,
                      textDecoration: item.isDone ? 'line-through' : 'none',
                      color: item.isDone ? 'var(--tf-color-text-tertiary)' : undefined,
                    }}
                  >
                    {item.text}
                  </Typography.Text>
                  <Button
                    type="text"
                    size="small"
                    icon={<Trash2 size={12} />}
                    onClick={async () => {
                      await issueApi.deleteChecklistItem(checklist.id, item.id);
                      refetch();
                    }}
                  />
                </Flex>
              ))}
          </Flex>

          <Flex gap={6}>
            <Input
              size="small"
              placeholder="Add an item…"
              value={newItemText[checklist.id] ?? ''}
              onChange={(event) =>
                setNewItemText((previous) => ({ ...previous, [checklist.id]: event.target.value }))
              }
              onPressEnter={() => addItem(checklist.id)}
            />
            <Button size="small" icon={<Plus size={13} />} onClick={() => addItem(checklist.id)} />
          </Flex>
        </Flex>
      ))}

      <Flex gap={6}>
        <Input
          placeholder="New checklist title…"
          value={newChecklistTitle}
          onChange={(event) => setNewChecklistTitle(event.target.value)}
          onPressEnter={createChecklist}
        />
        <Button icon={<Plus size={14} />} onClick={createChecklist}>
          Add Checklist
        </Button>
      </Flex>
    </Flex>
  );
}
