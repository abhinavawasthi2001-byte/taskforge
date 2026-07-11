'use client';

import { Smile } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Popover } from '@/components/ui/Popover';

/**
 * A small static grid rather than a full emoji library (`emoji-mart`
 * doesn't yet support React 19 — see the peer-dependency conflict this
 * avoided) — covers the common reaction/comment set without adding a
 * dependency the rest of the stack can't use.
 */
const COMMON_EMOJIS = [
  '😀',
  '😂',
  '😊',
  '😍',
  '🤔',
  '😅',
  '😢',
  '😮',
  '😡',
  '🎉',
  '👍',
  '👎',
  '👏',
  '🙏',
  '💪',
  '🔥',
  '✅',
  '❌',
  '⚠️',
  '🚀',
  '💡',
  '👀',
  '❤️',
  '⭐',
  '🐛',
  '🚧',
  '📌',
  '🎯',
  '⏰',
  '💯',
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

export function EmojiPicker({ onSelect }: EmojiPickerProps) {
  return (
    <Popover
      trigger="click"
      placement="topLeft"
      content={
        <div
          style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 4, width: 260 }}
        >
          {COMMON_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSelect(emoji)}
              style={{
                fontSize: 18,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                borderRadius: 6,
                padding: 4,
                lineHeight: 1,
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      }
    >
      <Button type="text" size="small" icon={<Smile size={15} />} />
    </Popover>
  );
}
