'use client';

import { Flex } from 'antd';
import { useEffect, useState } from 'react';

import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { BOARD_TYPES } from '@/types/board.types';
import type { Board, BoardType, BoardVisibility } from '@/types/board.types';

const TYPE_LABELS: Record<BoardType, string> = {
  kanban: 'Kanban',
  scrum: 'Scrum (coming soon)',
  personal: 'Personal',
  team: 'Team',
};

interface BoardFormValues {
  name: string;
  description: string;
  color: string;
  type: BoardType;
  visibility: BoardVisibility;
}

interface BoardFormModalProps {
  open: boolean;
  board?: Board | null;
  loading?: boolean;
  onSubmit: (values: BoardFormValues) => Promise<void>;
  onCancel: () => void;
}

const DEFAULT_VALUES: BoardFormValues = {
  name: '',
  description: '',
  color: '#4f46e5',
  type: 'kanban',
  visibility: 'project',
};

/** Shared by "Create Board" and Board Settings' general-info form. */
export function BoardFormModal({ open, board, loading, onSubmit, onCancel }: BoardFormModalProps) {
  const [values, setValues] = useState<BoardFormValues>(DEFAULT_VALUES);

  useEffect(() => {
    if (!open) return;
    setValues(
      board
        ? {
            name: board.name,
            description: board.description,
            color: board.color,
            type: board.type,
            visibility: board.visibility,
          }
        : DEFAULT_VALUES,
    );
  }, [open, board]);

  return (
    <Modal
      title={board ? 'Edit board' : 'Create board'}
      open={open}
      onCancel={onCancel}
      onOk={() => onSubmit(values)}
      okText={board ? 'Save' : 'Create'}
      confirmLoading={loading}
      okButtonProps={{ disabled: !values.name.trim() }}
      destroyOnHidden
    >
      <Flex vertical gap={4}>
        <FormItem label="Name" required>
          <Input
            value={values.name}
            onChange={(event) => setValues((v) => ({ ...v, name: event.target.value }))}
            placeholder="e.g. Sprint Board"
            autoFocus
          />
        </FormItem>
        <FormItem label="Description">
          <TextArea
            rows={2}
            value={values.description}
            onChange={(event) => setValues((v) => ({ ...v, description: event.target.value }))}
          />
        </FormItem>
        <Flex gap={12}>
          <div style={{ flex: 1 }}>
            <FormItem label="Type">
              <Select<BoardType>
                value={values.type}
                onChange={(type) => setValues((v) => ({ ...v, type }))}
                options={BOARD_TYPES.map((type) => ({ value: type, label: TYPE_LABELS[type] }))}
              />
            </FormItem>
          </div>
          <div style={{ flex: 1 }}>
            <FormItem label="Visibility">
              <Select<BoardVisibility>
                value={values.visibility}
                onChange={(visibility) => setValues((v) => ({ ...v, visibility }))}
                options={[
                  { value: 'project', label: 'Everyone on the project' },
                  { value: 'private', label: 'Only me' },
                ]}
              />
            </FormItem>
          </div>
        </Flex>
        <FormItem label="Color">
          <input
            type="color"
            value={values.color}
            onChange={(event) => setValues((v) => ({ ...v, color: event.target.value }))}
            style={{ width: 60, height: 32, border: 'none', background: 'none', cursor: 'pointer' }}
          />
        </FormItem>
      </Flex>
    </Modal>
  );
}
