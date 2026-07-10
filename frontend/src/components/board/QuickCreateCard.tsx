'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface QuickCreateCardProps {
  onCreate: (title: string) => Promise<void>;
}

/**
 * Inline card creation — the input stays open and focused after Enter
 * (nothing else steals focus during the async create), so a user can
 * rattle off several cards in a row ("Create Multiple Cards") without
 * re-opening anything. Escape cancels.
 */
export function QuickCreateCard({ onCreate }: QuickCreateCardProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const trimmed = title.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onCreate(trimmed);
      setTitle('');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) {
    return (
      <Button
        type="text"
        size="small"
        block
        icon={<Plus size={14} />}
        onClick={() => setOpen(true)}
        style={{ justifyContent: 'flex-start', color: 'var(--tf-color-text-tertiary)' }}
      >
        Add issue
      </Button>
    );
  }

  return (
    <Input
      autoFocus
      placeholder="Issue title, then Enter…"
      value={title}
      disabled={submitting}
      onChange={(event) => setTitle(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          void submit();
        }
        if (event.key === 'Escape') {
          setOpen(false);
          setTitle('');
        }
      }}
      onBlur={() => {
        if (!title.trim()) setOpen(false);
      }}
    />
  );
}
