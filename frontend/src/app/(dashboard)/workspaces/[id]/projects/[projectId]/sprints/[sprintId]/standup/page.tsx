'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, Form, Input, DatePicker, Avatar, Space, Row, Col, Alert, message, Empty } from 'antd';
import { ArrowLeft, Save, ShieldAlert, Sparkles, User } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { sprintApi } from '@/services/sprint.service';
import dayjs from 'dayjs';

export default function DailyStandupPage() {
  const { id: workspaceId, projectId, sprintId } = useParams<{ id: string; projectId: string; sprintId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form] = Form.useForm();
  const [selectedDate, setSelectedDate] = useState(dayjs());

  // Fetch standups list for selected date
  const { data: standups, isLoading, refetch } = useQuery({
    queryKey: ['standups', sprintId, selectedDate.format('YYYY-MM-DD')],
    queryFn: () => sprintApi.listStandups(sprintId, selectedDate.toISOString()),
    enabled: !!sprintId,
  });

  const saveStandupMutation = useMutation({
    mutationFn: (values: any) =>
      sprintApi.saveStandup(sprintId, {
        yesterday: values.yesterday,
        today: values.today,
        blockers: values.blockers || '',
        date: selectedDate.toISOString(),
      }),
    onSuccess: () => {
      message.success('Daily standup update posted');
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['standups', sprintId] });
    },
    onError: () => message.error('Failed to post standup update'),
  });

  const handleSave = async () => {
    const values = await form.validateFields();
    saveStandupMutation.mutate(values);
  };

  const getStandupSummaryText = () => {
    if (!standups || standups.length === 0) return 'No standup logs posted yet for this date.';
    const totalCount = standups.length;
    const blockerCount = standups.filter((s) => s.blockers.trim()).length;
    return `Summary: ${totalCount} updates posted. There are currently ${blockerCount} blocker alerts active.`;
  };

  return (
    <div>
      <PageHeader
        title="Daily Standups"
        subtitle="Yesterday, today, blockers updates. Sync with the team and identify bottlenecks."
        breadcrumb={{
          items: [
            { title: 'Sprints', href: `/workspaces/${workspaceId}/projects/${projectId}/sprints` },
            { title: 'Sprint detail', href: `/workspaces/${workspaceId}/projects/${projectId}/sprints/${sprintId}` },
            { title: 'Standups' },
          ],
        }}
        extra={
          <Space>
            <Button
              icon={<ArrowLeft size={14} />}
              onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/sprints/${sprintId}`)}
            >
              Back to Sprint
            </Button>
            <DatePicker
              value={selectedDate}
              onChange={(date) => date && setSelectedDate(date)}
              allowClear={false}
            />
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px' }}>
        <Row gutter={24}>
          {/* Post standup card */}
          <Col span={10}>
            <Card title="Post Today's Standup Update" style={{ background: 'var(--tf-color-bg-surface)' }}>
              <Form form={form} layout="vertical" onFinish={handleSave}>
                <Form.Item
                  name="yesterday"
                  label="What did you do yesterday?"
                  rules={[{ required: true, message: 'This field is required' }]}
                >
                  <Input.TextArea rows={3} placeholder="Implemented issue filters list…" maxLength={1000} />
                </Form.Item>

                <Form.Item
                  name="today"
                  label="What are you doing today?"
                  rules={[{ required: true, message: 'This field is required' }]}
                >
                  <Input.TextArea rows={3} placeholder="Refactoring chart metrics curves…" maxLength={1000} />
                </Form.Item>

                <Form.Item name="blockers" label="Any blockers?">
                  <Input placeholder="Waiting on backend routes review…" maxLength={500} />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<Save size={14} />}
                  loading={saveStandupMutation.isPending}
                >
                  Submit Update
                </Button>
              </Form>
            </Card>
          </Col>

          {/* Standup log timeline */}
          <Col span={14}>
            <Card
              title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={16} color="#6366f1" />
                  <span>Updates Timeline</span>
                </div>
              }
              style={{ background: 'var(--tf-color-bg-surface)' }}
            >
              <Alert
                message={getStandupSummaryText()}
                type={standups?.some((s) => s.blockers) ? 'warning' : 'info'}
                showIcon
                style={{ marginBottom: 16 }}
              />

              {isLoading ? (
                <Loader />
              ) : !standups || standups.length === 0 ? (
                <Empty description="No updates logged for this date" />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {standups.map((st) => (
                    <Card key={st.id} size="small" type="inner">
                      <div style={{ display: 'flex', gap: 12 }}>
                        <Avatar size="small" src={st.userId?.avatarUrl}>
                          {st.userId?.firstName?.[0] ?? 'U'}
                        </Avatar>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ margin: 0 }}>
                            {st.userId?.firstName} {st.userId?.lastName}
                          </h4>
                          <div style={{ marginTop: 8 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--tf-color-text-secondary)' }}>YESTERDAY</span>
                            <p style={{ margin: '2px 0 8px 0', fontSize: 13 }}>{st.yesterday}</p>

                            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--tf-color-text-secondary)' }}>TODAY</span>
                            <p style={{ margin: '2px 0 8px 0', fontSize: 13 }}>{st.today}</p>

                            {st.blockers && (
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  color: '#ef4444',
                                  fontSize: 12,
                                  background: 'var(--tf-color-danger-soft)',
                                  padding: '4px 8px',
                                  borderRadius: 4,
                                }}
                              >
                                <ShieldAlert size={12} />
                                <span>Blocker: {st.blockers}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </Card>
          </Col>
        </Row>
      </div>
    </div>
  );
}
