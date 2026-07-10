'use client';

import { Checkbox, Flex, InputNumber } from 'antd';
import { useEffect, useState } from 'react';

import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { MultiSelect } from '@/components/ui/MultiSelect';
import type { BoardColumn } from '@/types/board.types';
import type { ProjectStatusItem } from '@/types/project.types';

interface ColumnFormValues {
  name: string;
  color: string;
  statusIds: string[];
  wipLimit: number | null;
  isDoneColumn: boolean;
}

interface ColumnFormModalProps {
  open: boolean;
  column?: BoardColumn | null;
  statuses: ProjectStatusItem[];
  loading?: boolean;
  onSubmit: (values: ColumnFormValues) => Promise<void>;
  onCancel: () => void;
}

const DEFAULT_VALUES: ColumnFormValues = {
  name: '',
  color: '#94a3b8',
  statusIds: [],
  wipLimit: null,
  isDoneColumn: false,
};

/** Column CRUD — "Status Mapping" is a project status multi-select rather than free text, since dragging a card into this column sets `Issue.statusId` to the first mapped status (see backend `board.service.ts#moveIssues`). */
export function ColumnFormModal({
  open,
  column,
  statuses,
  loading,
  onSubmit,
  onCancel,
}: ColumnFormModalProps) {
  const [values, setValues] = useState<ColumnFormValues>(DEFAULT_VALUES);

  useEffect(() => {
    if (!open) return;
    setValues(
      column
        ? {
            name: column.name,
            color: column.color,
            statusIds: column.statusIds,
            wipLimit: column.wipLimit,
            isDoneColumn: column.isDoneColumn,
          }
        : DEFAULT_VALUES,
    );
  }, [open, column]);

  const valid = values.name.trim().length > 0 && values.statusIds.length > 0;

  return (
    <Modal
      title={column ? 'Edit column' : 'Create column'}
      open={open}
      onCancel={onCancel}
      onOk={() => onSubmit(values)}
      okText={column ? 'Save' : 'Create'}
      confirmLoading={loading}
      okButtonProps={{ disabled: !valid }}
      destroyOnHidden
    >
      <Flex vertical gap={4}>
        <FormItem label="Name" required>
          <Input
            value={values.name}
            onChange={(event) => setValues((v) => ({ ...v, name: event.target.value }))}
            placeholder="e.g. In Review"
            autoFocus
          />
        </FormItem>
        <FormItem label="Mapped statuses" required>
          <MultiSelect
            value={values.statusIds}
            onChange={(statusIds) => setValues((v) => ({ ...v, statusIds }))}
            options={statuses.map((status) => ({ value: status.id, label: status.name }))}
            placeholder="Which statuses land in this column?"
          />
        </FormItem>
        <Flex gap={12} align="center">
          <div style={{ flex: 1 }}>
            <FormItem label="WIP limit">
              <InputNumber
                style={{ width: '100%' }}
                min={1}
                value={values.wipLimit ?? undefined}
                onChange={(value) => setValues((v) => ({ ...v, wipLimit: value ?? null }))}
                placeholder="No limit"
              />
            </FormItem>
          </div>
          <div style={{ flex: 1 }}>
            <FormItem label="Color">
              <input
                type="color"
                value={values.color}
                onChange={(event) => setValues((v) => ({ ...v, color: event.target.value }))}
                style={{ width: 60, height: 32, border: 'none', background: 'none', cursor: 'pointer' }}
              />
            </FormItem>
          </div>
        </Flex>
        <Checkbox
          checked={values.isDoneColumn}
          onChange={(event) => setValues((v) => ({ ...v, isDoneColumn: event.target.checked }))}
        >
          Cards here count as completed (Done column)
        </Checkbox>
      </Flex>
    </Modal>
  );
}
