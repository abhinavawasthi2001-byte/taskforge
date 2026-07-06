'use client';

import React from 'react';
import { Button } from 'antd';
import { Columns, Plus } from 'lucide-react';

interface EmptyBoardProps {
  onAddColumn: () => void;
  canManage: boolean;
}

export default function EmptyBoard({ onAddColumn, canManage }: EmptyBoardProps) {
  return (
    <div className="empty-board">
      <div className="empty-board__icon">
        <Columns size={48} />
      </div>
      <h3 className="empty-board__title">No columns yet</h3>
      <p className="empty-board__desc">
        Create columns to start organizing your issues visually on this board.
      </p>
      {canManage && (
        <Button
          type="primary"
          icon={<Plus size={14} />}
          onClick={onAddColumn}
          size="large"
        >
          Add First Column
        </Button>
      )}
    </div>
  );
}
