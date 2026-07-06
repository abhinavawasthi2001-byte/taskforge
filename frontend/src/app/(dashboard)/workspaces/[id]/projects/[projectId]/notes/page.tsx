'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, Form, Input, Space, Row, Col, Modal, message, Empty, Tooltip, Badge } from 'antd';
import { Plus, RefreshCw, Pin, Trash2, Edit3, Palette, CheckCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { searchApi } from '@/services/search.service';

export default function NotesPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const queryClient = useQueryClient();

  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState('#1e293b');
  const [form] = Form.useForm();

  // Color options for sticky notes
  const colors = ['#1e293b', '#1e1b4b', '#064e3b', '#701a75', '#7c2d12', '#450a0a'];

  // Fetch Notes
  const { data: notes, isLoading, refetch } = useQuery({
    queryKey: ['workspace-notes', workspaceId],
    queryFn: () => searchApi.listNotes(workspaceId),
  });

  const createNoteMutation = useMutation({
    mutationFn: searchApi.createNote,
    onSuccess: () => {
      message.success('Note added');
      setIsNoteOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['workspace-notes', workspaceId] });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: (payload: { id: string; data: any }) => searchApi.updateNote(payload.id, payload.data),
    onSuccess: () => {
      message.success('Note updated');
      setIsNoteOpen(false);
      setEditingNoteId(null);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['workspace-notes', workspaceId] });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: searchApi.deleteNote,
    onSuccess: () => {
      message.success('Note deleted');
      queryClient.invalidateQueries({ queryKey: ['workspace-notes', workspaceId] });
    },
  });

  const togglePinMutation = useMutation({
    mutationFn: (payload: { id: string; isPinned: boolean }) =>
      searchApi.updateNote(payload.id, { isPinned: payload.isPinned }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-notes', workspaceId] });
    },
  });

  const handleCreateOrUpdate = async () => {
    const values = await form.validateFields();
    if (editingNoteId) {
      updateNoteMutation.mutate({
        id: editingNoteId,
        data: {
          title: values.title,
          content: values.content || '',
          color: selectedColor,
        },
      });
    } else {
      createNoteMutation.mutate({
        workspaceId,
        title: values.title,
        content: values.content || '',
        color: selectedColor,
      });
    }
  };

  const handleEditTrigger = (note: any) => {
    setEditingNoteId(note.id || note._id);
    setSelectedColor(note.color);
    form.setFieldsValue({
      title: note.title,
      content: note.content,
    });
    setIsNoteOpen(true);
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Scratchpad & Notes Board"
        subtitle="Organize personal and workspace markdown notes, pin reminders, and color-code categories."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: `/workspaces` },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Project', href: `/workspaces/${workspaceId}/projects/${projectId}` },
            { title: 'Notes' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Refresh
            </Button>
            <Button
              type="primary"
              icon={<Plus size={14} />}
              onClick={() => {
                setEditingNoteId(null);
                setSelectedColor('#1e293b');
                form.resetFields();
                setIsNoteOpen(true);
              }}
            >
              Add Note
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px' }}>
        {(!notes || notes.length === 0) ? (
          <Empty description="No notes. Post ideas, action lists, or code snippets!" />
        ) : (
          <Row gutter={[16, 16]}>
            {notes.map((note) => (
              <Col span={8} key={note.id || note._id}>
                <Card
                  title={note.title}
                  style={{
                    backgroundColor: note.color,
                    borderColor: 'transparent',
                    color: '#f8fafc',
                    minHeight: 180,
                  }}
                  extra={
                    <Space>
                      <Button
                        type="text"
                        size="small"
                        icon={<Pin size={13} style={{ fill: note.isPinned ? '#f1c40f' : 'transparent', color: note.isPinned ? '#f1c40f' : '#cbd5e1' }} />}
                        onClick={() => togglePinMutation.mutate({ id: note.id || note._id || '', isPinned: !note.isPinned })}
                      />
                      <Button
                        type="text"
                        size="small"
                        icon={<Edit3 size={13} style={{ color: '#cbd5e1' }} />}
                        onClick={() => handleEditTrigger(note)}
                      />
                      <Button
                        type="text"
                        size="small"
                        icon={<Trash2 size={13} style={{ color: '#ef4444' }} />}
                        onClick={() => {
                          if (confirm('Delete this note?')) {
                            deleteNoteMutation.mutate(note.id || note._id || '');
                          }
                        }}
                      />
                    </Space>
                  }
                >
                  <p style={{ whiteSpace: 'pre-wrap', fontSize: 13, color: '#cbd5e1', margin: 0 }}>
                    {note.content}
                  </p>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </div>

      <Modal
        title={editingNoteId ? 'Edit Note' : 'Create Sticky Note'}
        open={isNoteOpen}
        onOk={handleCreateOrUpdate}
        onCancel={() => setIsNoteOpen(false)}
        confirmLoading={createNoteMutation.isPending || updateNoteMutation.isPending}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Note Title" rules={[{ required: true, message: 'Title is required' }]}>
            <Input placeholder="Task checkmarks, dev notes…" />
          </Form.Item>

          <Form.Item name="content" label="Note Content (Markdown supported)">
            <Input.TextArea rows={5} placeholder="- Setup deployment pipelines&#10;- Deploy schema indexes…" />
          </Form.Item>

          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', marginBottom: 6, fontSize: 13 }}>Choose Theme Color</label>
            <Space>
              {colors.map((c) => (
                <div
                  key={c}
                  onClick={() => setSelectedColor(c)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    backgroundColor: c,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: selectedColor === c ? '2px solid #38bdf8' : 'none',
                  }}
                >
                  {selectedColor === c && <CheckCircle size={10} color="#38bdf8" />}
                </div>
              ))}
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
