'use client';

import React from 'react';
import { Plus } from 'lucide-react';

export default function EmptyColumn({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-column">
      <div className="empty-column__icon">📋</div>
      <p className="empty-column__text">No issues</p>
      <button className="empty-column__add" onClick={onAdd}>
        <Plus size={12} /> Add first issue
      </button>
    </div>
  );
}
