'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Space, Typography, Popconfirm, Card, Flex, Upload, Tooltip, Modal, Badge, List, Tag } from 'antd';
import { UploadCloud, FileText, Image as ImageIcon, Video, Archive, Trash2, Download, Eye, Layers } from 'lucide-react';

import { issueApi } from '@/services/issue.service';
import { useIssueAttachments } from '@/hooks/useIssues';
import { messageHelper } from '@/components/ui/messageHelper';
import type { IssueAttachment } from '@/types/issue.types';

interface AttachmentGalleryProps {
  issueId: string;
  editable?: boolean;
}

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function AttachmentGallery({ issueId, editable = true }: AttachmentGalleryProps) {
  const queryClient = useQueryClient();
  const { data: attachments = [], isLoading } = useIssueAttachments(issueId);

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [versionHistoryList, setVersionHistoryList] = useState<IssueAttachment[]>([]);
  const [dragOver, setDragOver] = useState(false);

  // Mutations
  const uploadMutation = useMutation({
    mutationFn: (file: File) => issueApi.uploadAttachment(issueId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-attachments', issueId] });
      messageHelper.success('File uploaded successfully');
    },
    onError: () => {
      messageHelper.error('Upload failed');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => issueApi.deleteAttachment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-attachments', issueId] });
      messageHelper.success('Attachment deleted');
    },
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (editable) setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (!editable) return;

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      uploadMutation.mutate(files[0]); // Upload first dropped file
    }
  };

  const handleManualUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      uploadMutation.mutate(files[0]);
    }
  };

  const showVersionHistory = (filename: string) => {
    const history = attachments.filter((x) => x.filename === filename).sort((a, b) => b.version - a.version);
    setVersionHistoryList(history);
    setVersionModalOpen(true);
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <ImageIcon size={28} style={{ color: '#52c41a' }} />;
    if (mimeType.startsWith('video/')) return <Video size={28} style={{ color: '#13c2c2' }} />;
    if (mimeType.includes('zip') || mimeType.includes('tar') || mimeType.includes('rar')) {
      return <Archive size={28} style={{ color: '#fa8c16' }} />;
    }
    return <FileText size={28} style={{ color: '#1890ff' }} />;
  };

  // Group latest version of each filename to hide redundant files in grid
  const latestAttachments = attachments.reduce((acc, current) => {
    const existing = acc.find((x) => x.filename === current.filename);
    if (!existing) {
      acc.push(current);
    } else if (current.version > existing.version) {
      // Replace with latest version
      const idx = acc.indexOf(existing);
      acc[idx] = current;
    }
    return acc;
  }, [] as IssueAttachment[]);

  return (
    <div>
      {/* Drag Drop Zone */}
      {editable && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          style={{
            border: `2px dashed ${dragOver ? 'var(--tf-color-primary, #1890ff)' : 'var(--tf-border-color, #d9d9d9)'}`,
            borderRadius: 8,
            padding: '24px 16px',
            textAlign: 'center',
            background: dragOver ? 'var(--tf-bg-hover, #e6f7ff)' : 'var(--tf-bg-component-dark, #fafafa)',
            cursor: 'pointer',
            transition: 'all 0.3s',
            marginBottom: 16,
          }}
          onClick={() => document.getElementById('manual-attachment-file')?.click()}
        >
          <input
            type="file"
            id="manual-attachment-file"
            style={{ display: 'none' }}
            onChange={handleManualUpload}
          />
          <Flex vertical align="center" gap={8}>
            <UploadCloud size={32} style={{ color: 'var(--tf-text-secondary, #8c8c8c)' }} />
            <Typography.Text strong style={{ fontSize: 13 }}>
              Drag & Drop file here, or click to browse
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 11 }}>
              Supports Images, Videos, PDF, ZIP, Office Docs up to 50MB
            </Typography.Text>
          </Flex>
        </div>
      )}

      {/* Attachments List / Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
        {latestAttachments.map((file) => {
          const isImg = file.mimeType.startsWith('image/');
          return (
            <Card
              key={file.id}
              bodyStyle={{ padding: 10 }}
              style={{
                borderRadius: 8,
                borderColor: 'var(--tf-border-color, #f0f0f0)',
                overflow: 'hidden',
              }}
            >
              <Flex vertical gap={8}>
                {/* Visual Preview */}
                <div
                  style={{
                    height: 100,
                    borderRadius: 6,
                    background: '#f5f5f5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  {isImg ? (
                    <img src={file.fileUrl} alt={file.filename} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    getFileIcon(file.mimeType)
                  )}

                  {/* Version indicator */}
                  {file.version > 1 && (
                    <Tooltip title="View Version History">
                      <Tag
                        color="purple"
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          showVersionHistory(file.filename);
                        }}
                        style={{
                          position: 'absolute',
                          top: 6,
                          left: 6,
                          margin: 0,
                          cursor: 'pointer',
                          borderRadius: 4,
                          fontSize: 10,
                          padding: '0 4px',
                        }}
                      >
                        <Flex align="center" gap={2}>
                          <Layers size={8} />
                          v{file.version}
                        </Flex>
                      </Tag>
                    </Tooltip>
                  )}
                </div>

                {/* File Title and Size */}
                <div>
                  <Typography.Text strong ellipsis style={{ display: 'block', fontSize: 12, margin: 0 }}>
                    {file.filename}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 10 }}>
                    {formatBytes(file.sizeBytes)}
                  </Typography.Text>
                </div>

                {/* Buttons Action bar */}
                <Flex gap={4}>
                  {isImg && (
                    <Button
                      size="small"
                      type="text"
                      icon={<Eye size={12} />}
                      onClick={() => setPreviewImage(file.fileUrl)}
                    />
                  )}
                  <a href={file.fileUrl} download={file.filename} style={{ display: 'inline-block' }}>
                    <Button size="small" type="text" icon={<Download size={12} />} />
                  </a>
                  {editable && (
                    <Popconfirm title="Delete file?" onConfirm={() => deleteMutation.mutate(file.id)}>
                      <Button size="small" type="text" danger icon={<Trash2 size={12} />} style={{ marginLeft: 'auto' }} />
                    </Popconfirm>
                  )}
                </Flex>
              </Flex>
            </Card>
          );
        })}
      </div>

      {attachments.length === 0 && (
        <Typography.Text type="secondary" style={{ fontStyle: 'italic', display: 'block', padding: '12px 0' }}>
          No attachments uploaded yet.
        </Typography.Text>
      )}

      {/* Image Preview Modal */}
      <Modal open={!!previewImage} footer={null} onCancel={() => setPreviewImage(null)} width={800}>
        {previewImage && (
          <img src={previewImage} alt="Attachment Preview" style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
        )}
      </Modal>

      {/* Version History Modal */}
      <Modal
        title="File Version History"
        open={versionModalOpen}
        footer={null}
        onCancel={() => setVersionModalOpen(false)}
      >
        <List
          dataSource={versionHistoryList}
          renderItem={(item, index) => (
            <List.Item>
              <Flex justify="space-between" align="center" style={{ width: '100%' }}>
                <Space>
                  {getFileIcon(item.mimeType)}
                  <div>
                    <Typography.Text strong style={{ fontSize: 13 }}>
                      {item.filename}
                    </Typography.Text>
                    <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block' }}>
                      Version {item.version} • {formatBytes(item.sizeBytes)} • {new Date(item.createdAt).toLocaleString()}
                    </Typography.Text>
                  </div>
                </Space>
                <Space>
                  <a href={item.fileUrl} download={item.filename}>
                    <Button size="small" type="primary" icon={<Download size={12} />}>
                      Download
                    </Button>
                  </a>
                  {index === 0 && (
                    <Tag color="green" style={{ margin: 0 }}>
                      Latest
                    </Tag>
                  )}
                </Space>
              </Flex>
            </List.Item>
          )}
        />
      </Modal>
    </div>
  );
}
