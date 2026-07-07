'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, List, Space, Modal, Form, Input, Select, Checkbox, message, Empty, Tag } from 'antd';
import { Plus, RefreshCw, Trash2, Key, Sliders, CheckSquare, Hash, Calendar } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { automationApi } from '@/services/automation.service';

const FIELD_ICONS: Record<string, React.ReactNode> = {
  short_text: <Key size={14} />,
  long_text: <Key size={14} />,
  number: <Hash size={14} />,
  date: <Calendar size={14} />,
  checkbox: <CheckSquare size={14} />,
  single_select: <Sliders size={14} />,
  multi_select: <Sliders size={14} />,
};

export default function CustomFieldsPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [form] = Form.useForm();
  const [fieldType, setFieldType] = useState<string>('short_text');

  // Fetch Custom Fields
  const { data: fields = [], isLoading, refetch } = useQuery({
    queryKey: ['workspace-custom-fields', workspaceId],
    queryFn: () => automationApi.listFields(workspaceId || ''),
    enabled: !!workspaceId,
  });

  const createFieldMutation = useMutation({
    mutationFn: (values: any) =>
      automationApi.createField({
        workspaceId: workspaceId || '',
        name: values.name,
        description: values.description,
        type: values.type,
        config: {
          isRequired: values.isRequired,
          options: values.options ? values.options.split(',').map((o: string) => o.trim()) : [],
        },
      }),
    onSuccess: () => {
      message.success('Custom field created successfully');
      setIsCreateOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['workspace-custom-fields', workspaceId] });
    },
    onError: () => message.error('Failed to create field (name must be unique)'),
  });

  const deleteFieldMutation = useMutation({
    mutationFn: automationApi.deleteField,
    onSuccess: () => {
      message.success('Custom field deleted');
      queryClient.invalidateQueries({ queryKey: ['workspace-custom-fields', workspaceId] });
    },
  });

  const handleCreateField = async () => {
    const values = await form.validateFields();
    createFieldMutation.mutate(values);
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Custom Fields Settings"
        subtitle="Add custom metadata variables to issues, enforce mandatory inputs and configure select items dropdown values."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Custom Fields' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Reload
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsCreateOpen(true)}>
              Add Custom Field
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        {fields.length === 0 ? (
          <Empty description="No custom fields configured for this workspace yet." />
        ) : (
          <List
            dataSource={fields}
            renderItem={(field) => (
              <Card key={field.id || field._id} size="small" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Space>
                      {FIELD_ICONS[field.type] || <Key size={14} />}
                      <strong style={{ fontSize: 14 }}>{field.name}</strong>
                      <Tag color="purple">{field.type.toUpperCase()}</Tag>
                      {field.config?.isRequired && <Tag color="red">REQUIRED</Tag>}
                    </Space>
                    <p style={{ fontSize: 12, color: 'var(--tf-color-text-secondary)', marginTop: 4, marginBottom: 0 }}>
                      {field.description || 'No description provided.'}
                    </p>
                    {field.config?.options && field.config.options.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>OPTIONS: </span>
                        {field.config.options.map((opt) => (
                          <Tag key={opt} style={{ fontSize: 10 }}>
                            {opt}
                          </Tag>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button
                    danger
                    size="small"
                    icon={<Trash2 size={12} />}
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this custom field? Existing issue inputs for this field will be hidden.')) {
                        deleteFieldMutation.mutate(field.id || field._id || '');
                      }
                    }}
                  />
                </div>
              </Card>
            )}
          />
        )}
      </div>

      <Modal
        title="Create Custom Field"
        open={isCreateOpen}
        onOk={handleCreateField}
        onCancel={() => setIsCreateOpen(false)}
        confirmLoading={createFieldMutation.isPending}
      >
        <Form form={form} layout="vertical" initialValues={{ type: 'short_text', isRequired: false }}>
          <Form.Item name="name" label="Field Name" rules={[{ required: true, message: 'Name is required' }]}>
            <Input placeholder="e.g. Customer Name, Billing Hours" />
          </Form.Item>
          <Form.Item name="description" label="Field Description">
            <Input.TextArea placeholder="Help text displayed in issue editor page" rows={2} />
          </Form.Item>
          <Form.Item name="type" label="Field Type" rules={[{ required: true }]}>
            <Select onChange={(val) => setFieldType(val)}>
              <Select.Option value="short_text">Short Text</Select.Option>
              <Select.Option value="long_text">Long Text</Select.Option>
              <Select.Option value="number">Number</Select.Option>
              <Select.Option value="date">Date picker</Select.Option>
              <Select.Option value="checkbox">Checkbox toggle</Select.Option>
              <Select.Option value="single_select">Dropdown (Single Select)</Select.Option>
              <Select.Option value="multi_select">Dropdown (Multi Select)</Select.Option>
            </Select>
          </Form.Item>

          {(fieldType === 'single_select' || fieldType === 'multi_select') && (
            <Form.Item
              name="options"
              label="Options (comma-separated)"
              rules={[{ required: true, message: 'Options list is required for select fields' }]}
            >
              <Input placeholder="e.g. Tier 1, Tier 2, Tier 3" />
            </Form.Item>
          )}

          <Form.Item name="isRequired" valuePropName="checked">
            <Checkbox>Enforce Mandatory Required Check</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
