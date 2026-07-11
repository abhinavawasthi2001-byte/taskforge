'use client';

import { Flex, Typography } from 'antd';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { confirmModal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';
import { RichTextEditor } from '@/components/richtext/RichTextEditor';
import { IssueQuickViewDrawer } from '@/components/issue/IssueQuickViewDrawer';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { ReleaseFormModal, ReleaseStatusBadge } from '@/components/release';
import { ROUTES } from '@/constants/routes.constants';
import { useProject } from '@/hooks/useProject';
import { useRecordRecentItem } from '@/hooks/useRecordRecentItem';
import { useRelease } from '@/hooks/useRelease';
import { releaseApi } from '@/services/release.service';
import { RELEASE_STATUSES, type ReleaseStatus } from '@/types/release.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

function InfoTab({
  release,
  canManage,
  onUpdated,
}: {
  release: NonNullable<ReturnType<typeof useRelease>['data']>['release'];
  canManage: boolean;
  onUpdated: () => void;
}) {
  return (
    <DashboardCard title="Details">
      <Flex vertical gap={12}>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          {release.description || 'No description'}
        </Typography.Paragraph>
        <Flex gap={24}>
          <Flex vertical gap={2}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Version
            </Typography.Text>
            <Typography.Text>{release.version}</Typography.Text>
          </Flex>
          <Flex vertical gap={2}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Target date
            </Typography.Text>
            <Typography.Text>
              {release.targetDate ? new Date(release.targetDate).toLocaleDateString() : 'Not set'}
            </Typography.Text>
          </Flex>
          <Flex vertical gap={2}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Status
            </Typography.Text>
            {canManage ? (
              <Select<ReleaseStatus>
                value={release.status}
                size="small"
                style={{ width: 140 }}
                options={RELEASE_STATUSES.map((status) => ({ value: status, label: status }))}
                onChange={(status) =>
                  releaseApi
                    .update(release.id, { status })
                    .then(() => onUpdated())
                    .catch((error) => messageHelper.error(getErrorMessage(error)))
                }
              />
            ) : (
              <ReleaseStatusBadge status={release.status} />
            )}
          </Flex>
        </Flex>
      </Flex>
    </DashboardCard>
  );
}

/** Release Details — general info + Release Notes tab (TipTap, same convention as `Issue.description`) + attached Issues tab. */
export default function ReleaseDetailPage() {
  const { id: workspaceId, projectId, releaseId } = useParams<{
    id: string;
    projectId: string;
    releaseId: string;
  }>();
  const router = useRouter();
  const { data: project } = useProject(projectId);
  const { data, isLoading, refetch } = useRelease(releaseId);
  useRecordRecentItem(workspaceId, 'release', releaseId);
  const [previewIssueId, setPreviewIssueId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingNote, setSavingNote] = useState(false);

  const canManage = project?.myPermissions.includes('sprint:manage') ?? false;

  if (isLoading || !data) {
    return <Loader />;
  }

  const { release, note, issues } = data;

  return (
    <div>
      <PageHeader
        title={release.name}
        subtitle={release.version}
        extra={
          canManage ? (
            <Flex gap={8}>
              <Button onClick={() => setEditOpen(true)}>Edit</Button>
              <Button
                danger
                onClick={() =>
                  confirmModal({
                    title: 'Delete this release?',
                    content: 'This cannot be undone.',
                    okText: 'Delete',
                    okButtonProps: { danger: true },
                    onOk: () =>
                      releaseApi
                        .remove(releaseId)
                        .then(() => {
                          messageHelper.success('Release deleted');
                          router.push(ROUTES.projectReleases(workspaceId, projectId));
                        })
                        .catch((error) => messageHelper.error(getErrorMessage(error))),
                  })
                }
              >
                Delete
              </Button>
            </Flex>
          ) : null
        }
      />

      <Tabs
        defaultActiveKey="info"
        items={[
          {
            key: 'info',
            label: 'Info',
            children: <InfoTab release={release} canManage={canManage} onUpdated={refetch} />,
          },
          {
            key: 'notes',
            label: 'Release Notes',
            children: (
              <DashboardCard title="Release Notes">
                <RichTextEditor
                  value={note?.content ?? null}
                  onChange={(doc, plainText) => {
                    setSavingNote(true);
                    releaseApi
                      .saveNote(releaseId, { content: doc, contentText: plainText })
                      .catch((error) => messageHelper.error(getErrorMessage(error)))
                      .finally(() => setSavingNote(false));
                  }}
                  placeholder="Write release notes…"
                />
                {savingNote && (
                  <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                    Saving…
                  </Typography.Text>
                )}
              </DashboardCard>
            ),
          },
          {
            key: 'issues',
            label: `Issues (${issues.length})`,
            children: (
              <DashboardCard title="Attached Issues">
                {issues.length === 0 ? (
                  <EmptyState description="No issues attached to this release" />
                ) : (
                  <Flex vertical gap={8}>
                    {issues.map((issue) => (
                      <Flex
                        key={issue.id}
                        align="center"
                        gap={10}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setPreviewIssueId(issue.id)}
                      >
                        <IssueTypeBadge type={issue.type} showLabel={false} />
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          {issue.key}
                        </Typography.Text>
                        <Typography.Text style={{ fontSize: 13 }}>{issue.title}</Typography.Text>
                        {canManage && (
                          <Button
                            type="text"
                            size="small"
                            style={{ marginLeft: 'auto' }}
                            onClick={(event) => {
                              event.stopPropagation();
                              releaseApi
                                .detachIssue(releaseId, issue.id)
                                .then(() => refetch())
                                .catch((error) => messageHelper.error(getErrorMessage(error)));
                            }}
                          >
                            Detach
                          </Button>
                        )}
                      </Flex>
                    ))}
                  </Flex>
                )}
              </DashboardCard>
            ),
          },
        ]}
      />

      <ReleaseFormModal
        open={editOpen}
        release={release}
        loading={savingEdit}
        onSubmit={async (values) => {
          setSavingEdit(true);
          try {
            await releaseApi.update(releaseId, { ...values, targetDate: values.targetDate || null });
            setEditOpen(false);
            refetch();
          } catch (error) {
            messageHelper.error(getErrorMessage(error));
          } finally {
            setSavingEdit(false);
          }
        }}
        onCancel={() => setEditOpen(false)}
      />

      <IssueQuickViewDrawer
        issueId={previewIssueId}
        workspaceId={workspaceId}
        projectId={projectId}
        onClose={() => setPreviewIssueId(null)}
        onChanged={refetch}
      />
    </div>
  );
}
