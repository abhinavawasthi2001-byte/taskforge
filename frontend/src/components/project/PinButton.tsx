'use client';

import { Pin } from 'lucide-react';

import { Button } from '@/components/ui/Button';

interface PinButtonProps {
  isPinned: boolean;
  onToggle: () => void;
  loading?: boolean;
}

export function PinButton({ isPinned, onToggle, loading }: PinButtonProps) {
  return (
    <Button
      type="text"
      loading={loading}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      icon={
        <Pin
          size={16}
          fill={isPinned ? 'var(--tf-color-primary)' : 'none'}
          style={{ color: isPinned ? 'var(--tf-color-primary)' : 'var(--tf-color-text-tertiary)' }}
        />
      }
      aria-label={isPinned ? 'Unpin project' : 'Pin project'}
    />
  );
}
