'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Form, Input, Select, Button, InputNumber, DatePicker, Row, Col, Space, Divider } from 'antd';
import dayjs from 'dayjs';

import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { ISSUE_TYPES } from '@/types/project.types';
import type { Issue } from '@/types/issue.types';
import type { ProjectStatusItem, ProjectPriority, ProjectLabel, ProjectMember } from '@/types/project.types';

interface IssueFormProps {
  initialValues?: Partial<Issue>;
  onSubmit: (values: any) => void;
  loading?: boolean;
  statuses: ProjectStatusItem[];
  priorities: ProjectPriority[];
  labels: ProjectLabel[];
  members: ProjectMember[];
  epics?: Issue[];
  sprints?: any[]; // Mock or active sprints
  onCancel?: () => void;
}

export function IssueForm({
  initialValues,
  onSubmit,
  loading = false,
  statuses,
  priorities,
  labels,
  members,
  epics = [],
  sprints = [],
  onCancel,
}: IssueFormProps) {
  const [form] = Form.useForm();

  const handleFinish = (values: any) => {
    // Format dates before sending to API
    const formatted = {
      ...values,
      startDate: values.startDate ? values.startDate.toISOString() : null,
      dueDate: values.dueDate ? values.dueDate.toISOString() : null,
      storyPoints: values.storyPoints !== undefined ? Number(values.storyPoints) : null,
      originalEstimate: values.originalEstimate !== undefined ? Number(values.originalEstimate) : null,
    };
    onSubmit(formatted);
  };

  const initialFormValues = {
    ...initialValues,
    startDate: initialValues?.startDate ? dayjs(initialValues.startDate) : undefined,
    dueDate: initialValues?.dueDate ? dayjs(initialValues.dueDate) : undefined,
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initialFormValues}
      onFinish={handleFinish}
      style={{ width: '100%' }}
    >
      <Form.Item
        name="title"
        label="Title"
        rules={[{ required: true, message: 'Please enter issue title' }]}
      >
        <Input placeholder="Fix connection timeouts on workspace settings page" size="large" />
      </Form.Item>

      <Form.Item name="description" label="Description">
        <Form.Item name="description" noStyle>
          <RichTextEditor
            value={form.getFieldValue('description') || ''}
            onChange={(val) => form.setFieldsValue({ description: val })}
          />
        </Form.Item>
      </Form.Item>

      <Row gutter={[16, 18]}>
        <Col xs={24} md={12}>
          <Form.Item
            name="issueType"
            label="Type"
            rules={[{ required: true, message: 'Please select issue type' }]}
          >
            <Select placeholder="Select issue type">
              {ISSUE_TYPES.map((t) => (
                <Select.Option key={t} value={t}>
                  <span style={{ textTransform: 'capitalize' }}>{t.replace('_', ' ')}</span>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            name="statusId"
            label="Workflow Status"
            rules={[{ required: true, message: 'Please select status' }]}
          >
            <Select placeholder="Select workflow status">
              {statuses.map((s) => (
                <Select.Option key={s.id} value={s.id}>
                  {s.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 18]}>
        <Col xs={24} md={12}>
          <Form.Item
            name="priorityId"
            label="Priority"
            rules={[{ required: true, message: 'Please select priority' }]}
          >
            <Select placeholder="Select priority">
              {priorities.map((p) => (
                <Select.Option key={p.id} value={p.id}>
                  {p.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item name="assigneeId" label="Assignee">
            <Select placeholder="Assign to team member" allowClear>
              {members.map((m) => (
                <Select.Option key={m.user.id} value={m.user.id}>
                  {m.user.firstName} {m.user.lastName} (@{m.user.username})
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 18]}>
        <Col xs={24} md={12}>
          <Form.Item name="epicId" label="Epic (Optional)">
            <Select placeholder="Link to epic issue" allowClear>
              {epics.map((e) => (
                <Select.Option key={e.id} value={e.id}>
                  [{e.key}] {e.title}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item name="sprintId" label="Sprint (Optional)">
            <Select placeholder="Select sprint" allowClear>
              <Select.Option value="607f1f77bcf86cd799439011">Sprint 1</Select.Option>
              <Select.Option value="607f1f77bcf86cd799439012">Sprint 2</Select.Option>
              <Select.Option value="607f1f77bcf86cd799439013">Sprint 3</Select.Option>
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 18]}>
        <Col xs={24} md={12}>
          <Form.Item name="storyPoints" label="Story Points">
            <InputNumber min={0} style={{ width: '100%' }} placeholder="e.g. 5" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 18]}>
        <Col xs={24} md={12}>
          <Form.Item name="startDate" label="Start Date">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item name="dueDate" label="Due Date">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[16, 18]}>
        <Col xs={24}>
          <Form.Item name="labels" label="Labels">
            <Select mode="multiple" placeholder="Select labels to tag" allowClear>
              {labels.map((l) => (
                <Select.Option key={l.id} value={l.id}>
                  {l.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Divider style={{ margin: '16px 0' }} />

      <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button type="primary" htmlType="submit" loading={loading}>
          {initialValues ? 'Save Changes' : 'Create Issue'}
        </Button>
      </Space>
    </Form>
  );
}
