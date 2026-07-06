'use client';

import React from 'react';
import { Modal, Form, Input, InputNumber, Switch, Select, ColorPicker } from 'antd';
import type { BoardColumnWithIssues } from '@/types/board.types';

interface ColumnSettingsModalProps {
  open: boolean;
  column: BoardColumnWithIssues | null;
  onSave: (columnId: string, values: {
    name: string;
    color: string;
    wipLimit: number | null;
    isDoneColumn: boolean;
  }) => void;
  onClose: () => void;
  loading?: boolean;
}

export default function ColumnSettingsModal({
  open,
  column,
  onSave,
  onClose,
  loading = false,
}: ColumnSettingsModalProps) {
  const [form] = Form.useForm();

  React.useEffect(() => {
    if (column && open) {
      form.setFieldsValue({
        name: column.name,
        color: column.color,
        wipLimit: column.wipLimit,
        isDoneColumn: column.isDoneColumn,
      });
    }
  }, [column, open, form]);

  const handleSave = async () => {
    const values = await form.validateFields();
    if (!column) return;
    onSave(column.id, {
      name: values.name,
      color: typeof values.color === 'string' ? values.color : values.color?.toHexString?.() ?? column.color,
      wipLimit: values.wipLimit ?? null,
      isDoneColumn: values.isDoneColumn ?? false,
    });
  };

  return (
    <Modal
      title="Column Settings"
      open={open}
      onOk={handleSave}
      onCancel={onClose}
      confirmLoading={loading}
      okText="Save Changes"
      width={420}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item
          name="name"
          label="Column Name"
          rules={[{ required: true, message: 'Name is required' }]}
        >
          <Input placeholder="e.g. In Progress" />
        </Form.Item>

        <Form.Item name="color" label="Column Color">
          <ColorPicker format="hex" showText />
        </Form.Item>

        <Form.Item
          name="wipLimit"
          label="WIP Limit"
          help="Maximum number of issues allowed in this column (leave empty for unlimited)"
        >
          <InputNumber min={1} max={999} style={{ width: '100%' }} placeholder="e.g. 5" />
        </Form.Item>

        <Form.Item name="isDoneColumn" label="Mark as Done Column" valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
}
