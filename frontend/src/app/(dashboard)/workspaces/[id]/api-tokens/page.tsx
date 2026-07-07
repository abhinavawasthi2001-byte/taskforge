'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, List, Space, Modal, Form, Input, Select, Tag, Alert, message, Empty } from 'antd';
import { Plus, RefreshCw, Trash2, Key, ShieldCheck, Calendar, Copy, Check } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { automationApi } from '@/services/automation.service';
import dayjs from 'dayjs';

export default function ApiTokensPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [form] = Form.useForm();
  const [copied, setCopied] = useState(false);

  // Fetch Tokens
  const { data: tokens = [], isLoading, refetch } = useQuery({
    queryKey: ['user-api-tokens'],
    queryFn: () => automationApi.listTokens(),
  });

  const generateTokenMutation = useMutation({
    mutationFn: (values: any) =>
      automationApi.generateToken({
        name: values.name,
        scopes: values.scopes,
        ttlDays: values.ttlDays ? Number(values.ttlDays) : undefined,
      }),
    onSuccess: (data) => {
      setGeneratedToken(data.token);
      queryClient.invalidateQueries({ queryKey: ['user-api-tokens'] });
    },
    onError: () => message.error('Failed to generate token'),
  });

  const revokeTokenMutation = useMutation({
    mutationFn: automationApi.revokeToken,
    onSuccess: () => {
      message.success('Token revoked');
      queryClient.invalidateQueries({ queryKey: ['user-api-tokens'] });
    },
  });

  const handleGenerateToken = async () => {
    const values = await form.validateFields();
    generateTokenMutation.mutate(values);
  };

  const handleCopy = () => {
    if (generatedToken) {
      navigator.clipboard.writeText(generatedToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      message.success('Token copied to clipboard!');
    }
  };

  const handleCloseGenerateModal = () => {
    setIsCreateOpen(false);
    setGeneratedToken(null);
    form.resetFields();
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Personal Access Tokens (PATs)"
        subtitle="Manage secure credentials keys to query TaskForge APIs programmatically from external scripts."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'API Access Tokens' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Reload
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsCreateOpen(true)}>
              Generate New Token
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        {tokens.length === 0 ? (
          <Empty description="No active API tokens found. Generate a Personal Access Token to authenticate REST calls." />
        ) : (
          <List
            dataSource={tokens}
            renderItem={(token) => (
              <Card key={token.id || token._id} size="small" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Space>
                      <Key size={16} color="#6366f1" />
                      <strong style={{ fontSize: 14 }}>{token.name}</strong>
                    </Space>
                    <div style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)', marginTop: 4 }}>
                      Created on {dayjs(token.createdAt).format('MMM DD, YYYY')}
                      {token.expiresAt ? ` • Expires on ${dayjs(token.expiresAt).format('MMM DD, YYYY')}` : ' • Never expires'}
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>SCOPES: </span>
                      {token.scopes.map((s) => (
                        <Tag key={s} color="geekblue" style={{ fontSize: 10 }}>{s.toUpperCase()}</Tag>
                      ))}
                    </div>
                  </div>

                  <Button
                    danger
                    size="small"
                    icon={<Trash2 size={12} />}
                    onClick={() => {
                      if (confirm('Revoke this API token immediately? Any scripts currently calling APIs with this key will fail.')) {
                        revokeTokenMutation.mutate(token.id || token._id || '');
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
        title="Generate Personal Access Token"
        open={isCreateOpen}
        onOk={generatedToken ? handleCloseGenerateModal : handleGenerateToken}
        onCancel={handleCloseGenerateModal}
        confirmLoading={generateTokenMutation.isPending}
        okText={generatedToken ? 'Done' : 'Generate'}
        cancelButtonProps={generatedToken ? { style: { display: 'none' } } : undefined}
      >
        {generatedToken ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
            <Alert
              message="Copy your token now!"
              description="For security reasons, this token will only be shown to you once. If you lose it, you will need to generate a new one."
              type="warning"
              showIcon
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                background: 'var(--tf-color-bg-container)',
                border: '1px dashed var(--tf-color-border)',
                borderRadius: 6,
              }}
            >
              <code style={{ fontSize: 13, color: '#e11d48', fontWeight: 600 }}>{generatedToken}</code>
              <Button
                icon={copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                onClick={handleCopy}
                type="text"
              />
            </div>
          </div>
        ) : (
          <Form form={form} layout="vertical" initialValues={{ scopes: ['read'] }}>
            <Form.Item name="name" label="Token Name" rules={[{ required: true, message: 'Name is required' }]}>
              <Input placeholder="e.g. My Script API Integration" />
            </Form.Item>
            <Form.Item name="scopes" label="Scopes" rules={[{ required: true, message: 'Select at least one scope' }]}>
              <Select mode="multiple">
                <Select.Option value="read">READ (Fetch issues and projects)</Select.Option>
                <Select.Option value="write">WRITE (Create/Edit issues and comments)</Select.Option>
                <Select.Option value="admin">ADMIN (Manage workflows/settings)</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="ttlDays" label="Expiration Option (days from now)">
              <Select defaultValue="">
                <Select.Option value="">Never Expire</Select.Option>
                <Select.Option value="30">30 Days</Select.Option>
                <Select.Option value="90">90 Days</Select.Option>
                <Select.Option value="365">1 Year</Select.Option>
              </Select>
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  );
}
