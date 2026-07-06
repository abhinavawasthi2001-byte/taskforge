'use client';

import React from 'react';
import { Modal, Form, Input, Select } from 'antd';
import type { BoardType, BoardVisibility } from '@/types/board.types';

interface BoardCreateModalProps {
  open: boolean;
  projectId: string;
  workspaceId: string;
  onSave: (values: {
    name: string;
    description?: string;
    boardType: BoardType;
    visibility: BoardVisibility;
    color: string;
  }) => void;
  onClose: () => void;
  loading?: boolean;
}

const BOARD_COLORS = [
  '#6366f1', '#3b82f6', '#10b981', '#f59e0b',
  '#ef4444', '#8b5cf6', '#06b6d4', '#f97316',
];

export default function BoardCreateModal({
  open,
  onSave,
  onClose,
  loading = false,
}: BoardCreateModalProps) {
  const [form] = Form.useForm();

  const handleSave = async () => {
    const values = await form.validateFields();
    onSave(values);
    form.resetFields();
  };

  return (
    <Modal
      title="Create Board"
      open={open}
      onOk={handleSave}
      onCancel={() => { onClose(); form.resetFields(); }}
      confirmLoading={loading}
      okText="Create Board"
      width={480}
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: 16 }}
        initialValues={{ boardType: 'kanban', visibility: 'public', color: '#6366f1' }}
      >
        <Form.Item
          name="name"
          label="Board Name"
          rules={[{ required: true, message: 'Name is required' }, { max: 100 }]}
        >
          <Input placeholder="e.g. Sprint Board" />
        </Form.Item>

        <Form.Item name="description" label="Description">
          <Input.TextArea rows={2} placeholder="Optional description…" maxLength={500} />
        </Form.Item>

        <Form.Item name="boardType" label="Board Type">
          <Select>
            <Select.Option value="kanban">Kanban</Select.Option>
            <Select.Option value="scrum">Scrum (Coming soon)</Select.Option>
            <Select.Option value="personal">Personal</Select.Option>
            <Select.Option value="team">Team</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item name="visibility" label="Visibility">
          <Select>
            <Select.Option value="public">Public — visible to all project members</Select.Option>
            <Select.Option value="private">Private — only you</Select.Option>
          </Select>
        </Form.Item>

        <Form.Item name="color" label="Color">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {BOARD_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => form.setFieldValue('color', c)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: c,
                  border: form.getFieldValue('color') === c
                    ? '2px solid #fff'
                    : '2px solid transparent',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        </Form.Item>
      </Form>
    </Modal>
  );
}
