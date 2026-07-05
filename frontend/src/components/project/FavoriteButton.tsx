'use client';

import { Star } from 'lucide-react';

import { Button } from '@/components/ui/Button';

interface FavoriteButtonProps {
  isFavorite: boolean;
  onToggle: () => void;
  loading?: boolean;
}

export function FavoriteButton({ isFavorite, onToggle, loading }: FavoriteButtonProps) {
  return (
    <Button
      type="text"
      loading={loading}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      icon={
        <Star
          size={16}
          fill={isFavorite ? 'var(--tf-color-warning)' : 'none'}
          style={{
            color: isFavorite ? 'var(--tf-color-warning)' : 'var(--tf-color-text-tertiary)',
          }}
        />
      }
      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
    />
  );
}
