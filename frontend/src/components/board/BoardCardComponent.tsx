'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Checkbox, Flex, Typography } from 'antd';
import { CheckSquare, MessageSquare, Paperclip, Eye as WatchIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { LabelBadge, PriorityBadge } from '@/components/project';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { UserAvatar } from '@/components/issue/UserAvatar';
import type { BoardCard, CardDensityMode } from '@/types/board.types';
import type { ProjectLabel, ProjectPriority } from '@/types/project.types';

function formatShortDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface CardBodyProps {
  card: BoardCard;
  prioritiesById: Map<string, ProjectPriority>;
  labelsById: Map<string, ProjectLabel>;
  density: CardDensityMode;
  selected?: boolean;
  selectable?: boolean;
  onSelectChange?: (issueId: string, selected: boolean) => void;
}

/** Pure visual rendering, shared by the live sortable card and its `<DragOverlay>` floating copy. */
function CardBody({ card, prioritiesById, labelsById, density, selected, selectable, onSelectChange }: CardBodyProps): ReactNode {
  const priority = card.priorityId ? prioritiesById.get(card.priorityId) : null;
  const isOverdue = card.dueDate && new Date(card.dueDate) < new Date();

  return (
    <Flex vertical gap={6}>
      <Flex align="center" justify="space-between" gap={6}>
        <Flex align="center" gap={6} style={{ minWidth: 0 }}>
          {selectable && (
            <Checkbox
              checked={selected}
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => onSelectChange?.(card.id, event.target.checked)}
            />
          )}
          <IssueTypeBadge type={card.type} showLabel={false} />
          <Typography.Text type="secondary" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
            {card.key}
          </Typography.Text>
        </Flex>
        {priority && <PriorityBadge priority={priority} />}
      </Flex>

      <Typography.Text style={{ fontSize: 13, lineHeight: 1.4 }}>{card.title}</Typography.Text>

      {density !== 'compact' && card.labelIds.length > 0 && (
        <Flex gap={4} wrap="wrap">
          {card.labelIds.slice(0, 4).map((id) => {
            const label = labelsById.get(id);
            return label ? <LabelBadge key={id} label={label} /> : null;
          })}
        </Flex>
      )}

      <Flex align="center" justify="space-between" gap={8}>
        <Flex align="center" gap={10} style={{ color: 'var(--tf-color-text-tertiary)' }}>
          {card.storyPoints !== null && (
            <Typography.Text style={{ fontSize: 11 }} type="secondary">
              {card.storyPoints} SP
            </Typography.Text>
          )}
          {card.checklistTotal > 0 && (
            <Flex align="center" gap={3}>
              <CheckSquare size={12} />
              <Typography.Text style={{ fontSize: 11 }} type="secondary">
                {card.checklistDone}/{card.checklistTotal}
              </Typography.Text>
            </Flex>
          )}
          {card.attachmentCount > 0 && (
            <Flex align="center" gap={3}>
              <Paperclip size={12} />
              <Typography.Text style={{ fontSize: 11 }} type="secondary">
                {card.attachmentCount}
              </Typography.Text>
            </Flex>
          )}
          {card.commentCount > 0 && (
            <Flex align="center" gap={3}>
              <MessageSquare size={12} />
              <Typography.Text style={{ fontSize: 11 }} type="secondary">
                {card.commentCount}
              </Typography.Text>
            </Flex>
          )}
          {card.watcherCount > 0 && (
            <Flex align="center" gap={3}>
              <WatchIcon size={12} />
              <Typography.Text style={{ fontSize: 11 }} type="secondary">
                {card.watcherCount}
              </Typography.Text>
            </Flex>
          )}
        </Flex>
        <Flex align="center" gap={8}>
          {card.dueDate && (
            <Typography.Text
              style={{
                fontSize: 11,
                color: isOverdue ? 'var(--tf-color-danger)' : 'var(--tf-color-text-tertiary)',
              }}
            >
              {formatShortDate(card.dueDate)}
            </Typography.Text>
          )}
          <UserAvatar user={card.assignee} size={22} />
        </Flex>
      </Flex>
    </Flex>
  );
}

const CARD_SHELL_STYLE: CSSProperties = {
  border: '1px solid var(--tf-color-border)',
  borderRadius: 'var(--tf-radius-control)',
  background: 'var(--tf-color-bg-surface)',
  padding: 10,
  marginBottom: 8,
  boxShadow: 'var(--tf-shadow-sm)',
  cursor: 'pointer',
};

interface BoardCardComponentProps extends CardBodyProps {
  onClick?: (issueId: string) => void;
}

/** The live, draggable card rendered inside a column's `SortableContext`. */
export function BoardCardComponent({ onClick, ...bodyProps }: BoardCardComponentProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: bodyProps.card.id,
    data: { type: 'card', card: bodyProps.card },
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        ...CARD_SHELL_STYLE,
        transform: CSS.Transform.toString(transform),
        transition: transition ?? undefined,
        opacity: isDragging ? 0.4 : 1,
      }}
      onClick={() => onClick?.(bodyProps.card.id)}
      {...attributes}
      {...listeners}
    >
      <CardBody {...bodyProps} />
    </div>
  );
}

/**
 * A plain, non-sortable copy for `<DragOverlay>` — the overlay renders
 * outside the live sortable list, so it must not register its own drag
 * source. Also reused (with `interactive`) by `SwimlaneBoardView`'s
 * read-only, click-to-open card rendering.
 */
export function BoardCardOverlay(props: CardBodyProps & { interactive?: boolean }) {
  const { interactive, ...bodyProps } = props;
  return (
    <div
      style={{
        ...CARD_SHELL_STYLE,
        boxShadow: interactive ? 'var(--tf-shadow-sm)' : 'var(--tf-shadow-md)',
        cursor: interactive ? 'pointer' : 'grabbing',
        width: interactive ? undefined : 280,
      }}
    >
      <CardBody {...bodyProps} />
    </div>
  );
}
