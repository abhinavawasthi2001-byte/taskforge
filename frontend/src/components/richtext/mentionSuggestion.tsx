'use client';

import type { SuggestionOptions } from '@tiptap/suggestion';
import { ReactRenderer } from '@tiptap/react';

import type { UserSummary } from '@/types/issue.types';

interface MentionListProps {
  items: UserSummary[];
  command: (item: { id: string; label: string }) => void;
  selectedIndex: number;
}

function MentionList({ items, command, selectedIndex }: MentionListProps) {
  if (items.length === 0) {
    return (
      <div className="tf-mention-list">
        <div className="tf-mention-empty">No matching people</div>
      </div>
    );
  }

  return (
    <div className="tf-mention-list">
      {items.map((item, index) => (
        <button
          type="button"
          key={item.id}
          className={`tf-mention-item ${index === selectedIndex ? 'is-active' : ''}`}
          onClick={() => command({ id: item.id, label: `${item.firstName} ${item.lastName}` })}
        >
          {item.firstName} {item.lastName}
          <span className="tf-mention-email">{item.email}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * `@mention` suggestion popup — implemented with a plain absolutely-
 * positioned `ReactRenderer` instead of tippy.js (the usual TipTap
 * recipe) to avoid adding another dependency; the popup tracks the
 * caret's `clientRect` on every keystroke via TipTap's own suggestion
 * lifecycle, which is all tippy.js would have wired up anyway.
 *
 * `SuggestionKeyDownProps` (the type `onKeyDown` receives) only carries
 * `view`/`event`/`range` — NOT `items`/`command` — so the latest values
 * from the most recent `onStart`/`onUpdate` are captured in closure
 * variables instead of read off the key-down props.
 */
export function createMentionSuggestion(
  fetchUsers: () => UserSummary[],
): Omit<SuggestionOptions<UserSummary>, 'editor'> {
  return {
    items: ({ query }) => {
      const users = fetchUsers();
      const term = query.trim().toLowerCase();
      if (!term) return users.slice(0, 8);
      return users
        .filter((user) => `${user.firstName} ${user.lastName}`.toLowerCase().includes(term))
        .slice(0, 8);
    },
    render: () => {
      let component: ReactRenderer<unknown, MentionListProps> | null = null;
      let popup: HTMLDivElement | null = null;
      let selectedIndex = 0;
      let latestItems: UserSummary[] = [];
      let latestCommand: (item: { id: string; label: string }) => void = () => undefined;

      function positionPopup(clientRect: (() => DOMRect | null) | null | undefined) {
        const rect = clientRect?.();
        if (rect && popup) {
          popup.style.left = `${rect.left + window.scrollX}px`;
          popup.style.top = `${rect.bottom + window.scrollY + 4}px`;
        }
      }

      return {
        onStart: (props) => {
          selectedIndex = 0;
          latestItems = props.items;
          latestCommand = props.command as never;

          component = new ReactRenderer(MentionList as never, {
            props: { items: props.items, command: props.command, selectedIndex },
            editor: props.editor,
          });
          popup = document.createElement('div');
          popup.style.position = 'absolute';
          popup.style.zIndex = '1100';
          popup.appendChild(component.element);
          document.body.appendChild(popup);
          positionPopup(props.clientRect);
        },
        onUpdate: (props) => {
          selectedIndex = 0;
          latestItems = props.items;
          latestCommand = props.command as never;
          component?.updateProps({ items: props.items, command: props.command, selectedIndex });
          positionPopup(props.clientRect);
        },
        onKeyDown: (props) => {
          if (props.event.key === 'Escape') {
            popup?.remove();
            return true;
          }
          if (props.event.key === 'ArrowDown') {
            selectedIndex = (selectedIndex + 1) % Math.max(latestItems.length, 1);
            component?.updateProps({ items: latestItems, command: latestCommand, selectedIndex });
            return true;
          }
          if (props.event.key === 'ArrowUp') {
            selectedIndex =
              (selectedIndex - 1 + Math.max(latestItems.length, 1)) %
              Math.max(latestItems.length, 1);
            component?.updateProps({ items: latestItems, command: latestCommand, selectedIndex });
            return true;
          }
          if (props.event.key === 'Enter') {
            const item = latestItems[selectedIndex];
            if (item) {
              latestCommand({ id: item.id, label: `${item.firstName} ${item.lastName}` });
            }
            return true;
          }
          return false;
        },
        onExit: () => {
          popup?.remove();
          component?.destroy();
        },
      };
    },
  };
}
