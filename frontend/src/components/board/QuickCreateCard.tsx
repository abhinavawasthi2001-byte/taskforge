'use client';

import React, { useState } from 'react';
import { Input } from 'antd';
import { X } from 'lucide-react';

interface QuickCreateCardProps {
  onSubmit: (title: string) => void;
  onCancel: () => void;
}

export default function QuickCreateCard({ onSubmit, onCancel }: QuickCreateCardProps) {
  const [title, setTitle] = useState('');

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      onCancel();
      return;
    }
    onSubmit(trimmed);
    setTitle('');
  };

  return (
    <div className="quick-create-card">
      <Input.TextArea
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Issue title…"
        autoSize={{ minRows: 2, maxRows: 4 }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
          if (e.key === 'Escape') onCancel();
        }}
        className="quick-create-card__input"
      />
      <div className="quick-create-card__actions">
        <button className="quick-create-card__submit" onClick={handleSubmit}>
          Create
        </button>
        <button className="quick-create-card__cancel" onClick={onCancel}>
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
