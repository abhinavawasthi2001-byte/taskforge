'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Form, Input, Button, Card, Select, ColorPicker, Alert, message, Divider } from 'antd';
import { ArrowLeft, Save, ShieldAlert } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { boardApi } from '@/services/board.service';

export default function BoardSettingsPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{ id: string; projectId: string; boardId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form] = Form.useForm();

  // Fetch Board Meta
  const { data: board, isLoading } = useQuery({
    queryKey: ['board', boardId],
    queryFn: () => boardApi.get(boardId),
    enabled: !!boardId,
  });

  useEffect(() => {
    if (board) {
      form.setFieldsValue({
        name: board.name,
        description: board.description,
        boardType: board.boardType,
        visibility: board.visibility,
        color: board.color,
      });
    }
  }, [board, form]);

  const updateMutation = useMutation({
    mutationFn: (values: any) => boardApi.update(boardId, values),
    onSuccess: () => {
      message.success('Board settings updated successfully');
      queryClient.invalidateQueries({ queryKey: ['board', boardId] });
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
    },
    onError: () => {
      message.error('Failed to update board settings');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => boardApi.delete(boardId),
    onSuccess: () => {
      message.success('Board deleted');
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
      router.push(`/workspaces/${workspaceId}/projects/${projectId}/boards`);
    },
    onError: () => {
      message.error('Failed to delete board');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () => boardApi.archive(boardId),
    onSuccess: () => {
      message.success('Board archived');
      queryClient.invalidateQueries({ queryKey: ['board', boardId] });
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
    },
    onError: () => {
      message.error('Failed to archive board');
    },
  });

  const restoreMutation = useMutation({
    mutationFn: () => boardApi.restore(boardId),
    onSuccess: () => {
      message.success('Board restored');
      queryClient.invalidateQueries({ queryKey: ['board', boardId] });
      queryClient.invalidateQueries({ queryKey: ['boards', projectId] });
    },
    onError: () => {
      message.error('Failed to restore board');
    },
  });

  const handleSave = async () => {
    const values = await form.validateFields();
    updateMutation.mutate({
      name: values.name,
      description: values.description,
      visibility: values.visibility,
      color: typeof values.color === 'string' ? values.color : values.color?.toHexString?.() ?? board?.color,
    });
  };

  if (isLoading) return <Loader />;
  if (!board) return <div>Board not found</div>;

  return (
    <div>
       <PageHeader
        title="Board Settings"
        subtitle="Modify board configurations, customize visual tags, or manage archival operations."
        breadcrumb={{
          items: [
            { title: 'Boards', href: `/workspaces/${workspaceId}/projects/${projectId}/boards` },
            { title: board.name, href: `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}` },
            { title: 'Settings' },
          ]
        }}
        extra={
          <Button
            icon={<ArrowLeft size={14} />}
            onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}`)}
          >
            Back to Board
          </Button>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800 }}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          {/* General settings */}
          <Card title="General Customization" style={{ marginBottom: 20 }}>
            <Form.Item
              name="name"
              label="Board Name"
              rules={[{ required: true, message: 'Board name is required' }]}
            >
              <Input />
            </Form.Item>

            <Form.Item name="description" label="Description">
              <Input.TextArea rows={3} placeholder="Provide details about the board scope…" />
            </Form.Item>

            <Form.Item name="visibility" label="Board Visibility">
              <Select>
                <Select.Option value="public">Public (Visible to all project members)</Select.Option>
                <Select.Option value="private">Private (Only you can access)</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item name="color" label="Theme Accent Color">
              <ColorPicker format="hex" showText />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              icon={<Save size={14} />}
              loading={updateMutation.isPending}
            >
              Save Settings
            </Button>
          </Card>
        </Form>

        {/* Danger zone card */}
        <Card
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--tf-color-danger)' }}>
              <ShieldAlert size={18} />
              <span>Danger Zone</span>
            </div>
          }
          style={{ borderColor: 'var(--tf-color-danger-soft)' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {board.isArchived ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: 0 }}>Restore Board</h4>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--tf-color-text-secondary)' }}>
                    Restore this board to visual dashboards.
                  </p>
                </div>
                <Button type="primary" onClick={() => restoreMutation.mutate()} loading={restoreMutation.isPending}>
                  Restore Board
                </Button>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: 0 }}>Archive Board</h4>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--tf-color-text-secondary)' }}>
                    Archive this board to hide it from active boards views.
                  </p>
                </div>
                <Button onClick={() => archiveMutation.mutate()} loading={archiveMutation.isPending}>
                  Archive Board
                </Button>
              </div>
            )}

            <Divider style={{ margin: '8px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ margin: 0, color: 'var(--tf-color-danger)' }}>Permanently Delete</h4>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--tf-color-text-secondary)' }}>
                  This will completely remove the board and all of its custom column layout positions.
                </p>
              </div>
              <Button
                danger
                type="primary"
                onClick={() => {
                  if (confirm('Delete this board permanently? This action is irreversible.')) {
                    deleteMutation.mutate();
                  }
                }}
                loading={deleteMutation.isPending}
              >
                Delete Board
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
