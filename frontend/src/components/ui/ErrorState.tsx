'use client';

import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/Button';

export interface ErrorStateProps {
  title?: ReactNode;
  description?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
}

/**
 * "This failed to load" placeholder for a page/section with nothing to show
 * because a fetch failed — same shape family as `EmptyState`, for when a
 * toast alone (via `messageHelper`) isn't enough because there's no content
 * behind it to fall back to. Doesn't replace toasts, which stay the
 * mechanism for transient action-result feedback.
 */
export function ErrorState({
  title = 'Something went wrong',
  description = 'This content failed to load. Please try again.',
  onRetry,
  retryLabel = 'Retry',
}: ErrorStateProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: '48px 24px',
        textAlign: 'center',
      }}
    >
      <CircleAlert size={32} color="var(--tf-color-danger)" />
      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--tf-color-text-primary)' }}>
        {title}
      </div>
      {description && (
        <div style={{ fontSize: 13, color: 'var(--tf-color-text-secondary)', maxWidth: 360 }}>
          {description}
        </div>
      )}
      {onRetry && (
        <Button size="small" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
