'use client';

import { Flex, Typography } from 'antd';

import { EmptyState } from '@/components/ui/EmptyState';
import { BoardCardOverlay } from '@/components/board/BoardCardComponent';
import type { BoardCard, BoardColumnWithCards, CardDensityMode, SwimlaneMode } from '@/types/board.types';
import type { ProjectLabel, ProjectPriority } from '@/types/project.types';
import type { UserSummary } from '@/types/issue.types';

interface SwimlaneBoardViewProps {
  columns: BoardColumnWithCards[];
  swimlane: SwimlaneMode;
  density: CardDensityMode;
  prioritiesById: Map<string, ProjectPriority>;
  labelsById: Map<string, ProjectLabel>;
  onCardClick: (issueId: string) => void;
}

function swimlaneKey(card: BoardCard, mode: SwimlaneMode): string {
  switch (mode) {
    case 'assignee':
      return card.assignee?.id ?? 'unassigned';
    case 'priority':
      return card.priorityId ?? 'none';
    case 'epic':
      return card.epicId ?? 'none';
    case 'type':
      return card.type;
    case 'label':
      return card.labelIds[0] ?? 'none';
    default:
      return 'all';
  }
}

function swimlaneLabel(
  key: string,
  mode: SwimlaneMode,
  assigneesById: Map<string, UserSummary>,
  prioritiesById: Map<string, ProjectPriority>,
  labelsById: Map<string, ProjectLabel>,
): string {
  if (mode === 'assignee') return key === 'unassigned' ? 'Unassigned' : (assigneesById.get(key)?.firstName ?? 'Unknown');
  if (mode === 'priority') return key === 'none' ? 'No priority' : (prioritiesById.get(key)?.name ?? 'Unknown');
  if (mode === 'label') return key === 'none' ? 'No label' : (labelsById.get(key)?.name ?? 'Unknown');
  if (mode === 'type') return key;
  if (mode === 'epic') return key === 'none' ? 'No epic' : key;
  return 'All';
}

/**
 * Jira-style horizontal swimlane bands — grouping/viewing aid only, NOT
 * drag-drop enabled (see docs/phase-6-boards.md's "Swimlanes" scope
 * note: reordering rank position within a swimlane-reshuffled visual
 * order would drift from the column's real rank order, so switching
 * back to "No swimlanes" is how a user reorders/moves cards).
 */
export function SwimlaneBoardView({
  columns,
  swimlane,
  density,
  prioritiesById,
  labelsById,
  onCardClick,
}: SwimlaneBoardViewProps) {
  const assigneesById = new Map(
    columns
      .flatMap((column) => column.cards)
      .filter((card) => card.assignee)
      .map((card) => [card.assignee!.id, card.assignee!]),
  );

  const laneKeys = [
    ...new Set(columns.flatMap((column) => column.cards).map((card) => swimlaneKey(card, swimlane))),
  ];

  if (laneKeys.length === 0) {
    return <EmptyState description="No issues on this board yet" />;
  }

  return (
    <Flex vertical gap={16} style={{ overflowX: 'auto' }}>
      {laneKeys.map((laneKey) => (
        <div key={laneKey}>
          <Typography.Text strong style={{ fontSize: 12.5, display: 'block', marginBottom: 8 }}>
            {swimlaneLabel(laneKey, swimlane, assigneesById, prioritiesById, labelsById)}
          </Typography.Text>
          <Flex gap={12} align="flex-start">
            {columns.map((column) => {
              const cards = column.cards.filter((card) => swimlaneKey(card, swimlane) === laneKey);
              return (
                <div
                  key={column.id}
                  style={{
                    width: 260,
                    flexShrink: 0,
                    border: '1px solid var(--tf-color-border)',
                    borderRadius: 'var(--tf-radius-card)',
                    padding: 8,
                    background: 'var(--tf-color-bg-page)',
                  }}
                >
                  <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
                    {column.name} · {cards.length}
                  </Typography.Text>
                  <div style={{ marginTop: 6 }}>
                    {cards.map((card) => (
                      <div key={card.id} onClick={() => onCardClick(card.id)}>
                        <BoardCardOverlay
                          card={card}
                          prioritiesById={prioritiesById}
                          labelsById={labelsById}
                          density={density}
                          interactive
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </Flex>
        </div>
      ))}
    </Flex>
  );
}
