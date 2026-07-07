'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, List, Space, Modal, Form, Input, Select, Checkbox, message, Empty, Tooltip, Badge } from 'antd';
import { Plus, RefreshCw, Trash2, Mail, Calendar, Sparkles, FileText, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { analyticsApi } from '@/services/analytics.service';
import dayjs from 'dayjs';

export default function ReportsPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  const [form] = Form.useForm();
  const [scheduleForm] = Form.useForm();

  // Fetch Saved Reports
  const { data: reports = [], isLoading, refetch } = useQuery({
    queryKey: ['workspace-reports', workspaceId],
    queryFn: () => analyticsApi.listReports(workspaceId || ''),
    enabled: !!workspaceId,
  });

  const saveReportMutation = useMutation({
    mutationFn: (values: any) =>
      analyticsApi.createReport({
        workspaceId: workspaceId || '',
        title: values.title,
        type: values.type,
        filters: { dateRange: 'last_30_days' },
      }),
    onSuccess: () => {
      message.success('Report query saved');
      setIsCreateOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['workspace-reports', workspaceId] });
    },
    onError: () => message.error('Failed to save report'),
  });

  const deleteReportMutation = useMutation({
    mutationFn: analyticsApi.deleteReport,
    onSuccess: () => {
      message.success('Report query deleted');
      queryClient.invalidateQueries({ queryKey: ['workspace-reports', workspaceId] });
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: (values: any) =>
      analyticsApi.scheduleReport({
        workspaceId: workspaceId || '',
        reportId: selectedReportId || '',
        schedule: values.schedule,
        recipients: values.recipients.split(',').map((email: string) => email.trim()),
      }),
    onSuccess: () => {
      message.success('Report scheduled successfully for delivery');
      setIsScheduleOpen(false);
      scheduleForm.resetFields();
    },
    onError: () => message.error('Failed to schedule report'),
  });

  const handleSaveReport = async () => {
    const values = await form.validateFields();
    saveReportMutation.mutate(values);
  };

  const handleScheduleReport = async () => {
    const values = await scheduleForm.validateFields();
    scheduleMutation.mutate(values);
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Saved Reports & Delivery Scheduler"
        subtitle="Manage saved query configurations, export filters, and automate email delivery schedules."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Reports' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Reload
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsCreateOpen(true)}>
              Save Report Query
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        {reports.length === 0 ? (
          <Empty description="No saved report configurations. Save a query to start planning automated delivery schedules!" />
        ) : (
          <List
            dataSource={reports}
            renderItem={(report) => (
              <Card key={report.id || report._id} size="small" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Space>
                      <FileText size={16} color="#6366f1" />
                      <strong style={{ fontSize: 14 }}>{report.title}</strong>
                      <Badge count={report.type.replace('_', ' ').toUpperCase()} style={{ backgroundColor: '#475569' }} />
                    </Space>
                    <div style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)', marginTop: 4 }}>
                      Saved on {dayjs(report.createdAt).format('MMM DD, YYYY')}
                    </div>
                  </div>

                  <Space>
                    <Button
                      size="small"
                      icon={<Calendar size={12} />}
                      onClick={() => {
                        setSelectedReportId(report.id || report._id || null);
                        setIsScheduleOpen(true);
                      }}
                    >
                      Schedule Email
                    </Button>
                    <Button
                      size="small"
                      danger
                      icon={<Trash2 size={12} />}
                      onClick={() => {
                        if (confirm('Delete this saved report query?')) {
                          deleteReportMutation.mutate(report.id || report._id || '');
                        }
                      }}
                    />
                  </Space>
                </div>
              </Card>
            )}
          />
        )}
      </div>

      {/* Save report modal */}
      <Modal
        title="Save Report Configuration Query"
        open={isCreateOpen}
        onOk={handleSaveReport}
        onCancel={() => setIsCreateOpen(false)}
        confirmLoading={saveReportMutation.isPending}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Report Title" rules={[{ required: true, message: 'Title is required' }]}>
            <Input placeholder="e.g. Q3 Velocity Burndown" />
          </Form.Item>
          <Form.Item name="type" label="Report Metric Type" rules={[{ required: true, message: 'Type is required' }]}>
            <Select>
              <Select.Option value="time_tracking">Time Logged Tracker</Select.Option>
              <Select.Option value="velocity">Sprint Velocity Summary</Select.Option>
              <Select.Option value="burndown">Sprint Burndown</Select.Option>
              <Select.Option value="workload">Member Workloads</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* Schedule email modal */}
      <Modal
        title="Schedule Automated Email Reports"
        open={isScheduleOpen}
        onOk={handleScheduleReport}
        onCancel={() => setIsScheduleOpen(false)}
        confirmLoading={scheduleMutation.isPending}
      >
        <Form form={scheduleForm} layout="vertical">
          <Form.Item name="schedule" label="Delivery Schedule Interval" rules={[{ required: true, message: 'Interval is required' }]}>
            <Select>
              <Select.Option value="daily">Every Morning (Daily)</Select.Option>
              <Select.Option value="weekly">Monday morning (Weekly)</Select.Option>
              <Select.Option value="monthly">1st of month (Monthly)</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="recipients"
            label="Recipient Emails (comma-separated)"
            rules={[{ required: true, message: 'At least one recipient email is required' }]}
          >
            <Input placeholder="e.g. manager@firm.com, team@firm.com" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
