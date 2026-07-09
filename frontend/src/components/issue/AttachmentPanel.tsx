'use client';

import { Flex, Typography, Upload } from 'antd';
import { Download, FileText, Trash2, UploadCloud } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { messageHelper } from '@/components/ui/messageHelper';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { env } from '@/constants/env.constants';
import { useIssueAttachments } from '@/hooks/useIssueAttachments';
import { issueApi } from '@/services/issue.service';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface AttachmentPanelProps {
  issueId: string;
}

function resolveFileUrl(url: string): string {
  return url.startsWith('http') ? url : `${env.backendOrigin}${url}`;
}

function isImage(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

/** Drag/drop upload + preview/download/delete/version-history — the spec's "ATTACHMENTS" section. No server-side thumbnailing yet (see docs/phase-5-issues.md), so images render at natural size, capped by CSS. */
export function AttachmentPanel({ issueId }: AttachmentPanelProps) {
  const { data: attachments, refetch } = useIssueAttachments(issueId);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      await issueApi.uploadAttachment(issueId, file);
      refetch();
    } catch {
      messageHelper.error('Upload failed');
    } finally {
      setUploading(false);
    }
    return false;
  };

  return (
    <Flex vertical gap={16}>
      <Upload.Dragger
        multiple
        showUploadList={false}
        beforeUpload={handleUpload}
        disabled={uploading}
        style={{ padding: 16 }}
      >
        <UploadCloud size={28} style={{ color: 'var(--tf-color-text-tertiary)' }} />
        <Typography.Paragraph style={{ marginTop: 8, marginBottom: 0, fontSize: 13 }}>
          Drag & drop files here, or click to browse
        </Typography.Paragraph>
        <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
          Images, videos, PDFs, ZIPs, and Office documents up to 25MB
        </Typography.Text>
      </Upload.Dragger>

      {(attachments ?? []).length === 0 ? (
        <EmptyState description="No attachments yet" />
      ) : (
        <Flex wrap gap={12}>
          {(attachments ?? []).map((attachment) => (
            <Flex
              key={attachment.id}
              vertical
              gap={6}
              style={{
                width: 180,
                border: '1px solid var(--tf-color-border)',
                borderRadius: 8,
                padding: 10,
              }}
            >
              {isImage(attachment.mimeType) ? (
                // eslint-disable-next-line @next/next/no-img-element -- attachments are user-uploaded, arbitrary-origin files; next/image's domain allowlist doesn't fit here.
                <img
                  src={resolveFileUrl(attachment.fileUrl)}
                  alt={attachment.fileName}
                  style={{ width: '100%', height: 100, objectFit: 'cover', borderRadius: 6 }}
                />
              ) : (
                <Flex
                  align="center"
                  justify="center"
                  style={{ height: 100, background: 'var(--tf-color-bg-subtle)', borderRadius: 6 }}
                >
                  <FileText size={32} style={{ color: 'var(--tf-color-text-tertiary)' }} />
                </Flex>
              )}
              <Typography.Text ellipsis style={{ fontSize: 12.5 }} title={attachment.fileName}>
                {attachment.fileName}
              </Typography.Text>
              <Flex align="center" gap={6}>
                <UserAvatar user={attachment.uploader} size={20} />
                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                  {formatRelativeTime(attachment.createdAt)}
                </Typography.Text>
              </Flex>
              <Flex gap={4}>
                <Button
                  size="small"
                  type="text"
                  icon={<Download size={13} />}
                  href={resolveFileUrl(attachment.fileUrl)}
                  target="_blank"
                />
                <Popconfirm
                  title="Delete this attachment?"
                  onConfirm={async () => {
                    await issueApi.deleteAttachment(attachment.id);
                    refetch();
                  }}
                >
                  <Button size="small" type="text" danger icon={<Trash2 size={13} />} />
                </Popconfirm>
              </Flex>
            </Flex>
          ))}
        </Flex>
      )}
    </Flex>
  );
}
