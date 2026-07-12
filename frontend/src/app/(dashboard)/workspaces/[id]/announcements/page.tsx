'use client';

import { Flex, Typography } from 'antd';
import { Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { TextArea } from '@/components/ui/TextArea';
import { Tooltip } from '@/components/ui/Tooltip';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { useAnnouncements } from '@/hooks/useAnnouncements';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { notificationApi } from '@/services/notification.service';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/**
 * Workspace announcements — read for every member; publish/pin/delete for
 * `workspace:manage` holders (owner/admin), mirroring the backend guard.
 * Publishing fans out an `announcement_published` notification to every
 * member through the standard preference-gated dispatcher.
 */
export default function WorkspaceAnnouncementsPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const { hasPermission } = useWorkspaceContext();
  const { data, isLoading, refetch } = useAnnouncements(workspaceId, false, 50);

  const canManage = hasPermission('workspace:manage');
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handlePublish = async () => {
    if (!title.trim()) return;
    setIsSaving(true);
    try {
      await notificationApi.createAnnouncement({
        workspaceId,
        title: title.trim(),
        body: body.trim() || undefined,
      });
      setComposerOpen(false);
      setTitle('');
      setBody('');
      refetch();
      messageHelper.success('Announcement published');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePin = async (announcementId: string, isPinned: boolean) => {
    try {
      await notificationApi.updateAnnouncement(announcementId, { workspaceId, isPinned: !isPinned });
      refetch();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  const handleDelete = async (announcementId: string) => {
    try {
      await notificationApi.removeAnnouncement(announcementId, workspaceId);
      refetch();
      messageHelper.success('Announcement deleted');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  const announcements = data?.items ?? [];

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="Workspace-wide updates from the people running it"
        extra={
          canManage ? (
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setComposerOpen(true)}>
              New announcement
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <ListRowsSkeleton rows={4} />
      ) : announcements.length === 0 ? (
        <EmptyState description="No announcements yet" />
      ) : (
        <Flex vertical gap={12} style={{ maxWidth: 760 }}>
          {announcements.map((announcement) => {
            const expired =
              announcement.expiresAt !== null && new Date(announcement.expiresAt) < new Date();
            return (
              <DashboardCard key={announcement.id}>
                <Flex vertical gap={8}>
                  <Flex align="center" gap={8}>
                    <Megaphone size={15} style={{ color: 'var(--tf-color-primary)', flexShrink: 0 }} />
                    <Typography.Text strong style={{ fontSize: 14.5, flex: 1 }}>
                      {announcement.title}
                    </Typography.Text>
                    {announcement.isPinned && (
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        Pinned
                      </Typography.Text>
                    )}
                    {expired && (
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        Expired
                      </Typography.Text>
                    )}
                    {canManage && (
                      <Flex gap={2}>
                        <Tooltip title={announcement.isPinned ? 'Unpin' : 'Pin'}>
                          <IconButton
                            size="small"
                            icon={
                              <Pin
                                size={14}
                                fill={announcement.isPinned ? 'var(--tf-color-primary)' : 'none'}
                                color={announcement.isPinned ? 'var(--tf-color-primary)' : undefined}
                              />
                            }
                            onClick={() => handleTogglePin(announcement.id, announcement.isPinned)}
                          />
                        </Tooltip>
                        <Popconfirm
                          title="Delete this announcement?"
                          onConfirm={() => handleDelete(announcement.id)}
                        >
                          <IconButton size="small" danger icon={<Trash2 size={14} />} />
                        </Popconfirm>
                      </Flex>
                    )}
                  </Flex>
                  {announcement.body && (
                    <Typography.Paragraph style={{ margin: 0, fontSize: 13.5, whiteSpace: 'pre-wrap' }}>
                      {announcement.body}
                    </Typography.Paragraph>
                  )}
                  <Flex align="center" gap={8}>
                    <UserAvatar user={announcement.author} size={20} showTooltip={false} />
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {announcement.author
                        ? `${announcement.author.firstName} ${announcement.author.lastName}`
                        : 'Someone'}{' '}
                      · {formatRelativeTime(announcement.createdAt)}
                    </Typography.Text>
                  </Flex>
                </Flex>
              </DashboardCard>
            );
          })}
        </Flex>
      )}

      <Modal
        title="New announcement"
        open={composerOpen}
        onCancel={() => setComposerOpen(false)}
        onOk={handlePublish}
        okText="Publish"
        confirmLoading={isSaving}
        okButtonProps={{ disabled: !title.trim() }}
      >
        <Flex vertical gap={12}>
          <Input
            placeholder="Title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            autoFocus
          />
          <TextArea
            placeholder="Details (optional)"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            maxLength={5000}
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Publishing notifies every workspace member (respecting their notification preferences).
          </Typography.Text>
        </Flex>
      </Modal>
    </div>
  );
}
