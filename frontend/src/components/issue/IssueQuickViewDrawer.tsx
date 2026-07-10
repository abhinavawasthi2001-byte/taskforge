'use client';

import { Col, Row } from 'antd';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Drawer } from '@/components/ui/Drawer';
import { Loader } from '@/components/ui/Loader';
import { Tabs } from '@/components/ui/Tabs';
import { RichTextEditor } from '@/components/richtext/RichTextEditor';
import { ChecklistPanel } from '@/components/issue/ChecklistPanel';
import { CommentThread } from '@/components/issue/CommentThread';
import { IssueDetailHeader } from '@/components/issue/IssueDetailHeader';
import { IssueSidebarFields } from '@/components/issue/IssueSidebarFields';
import { RelationsPanel } from '@/components/issue/RelationsPanel';
import { SubtasksPanel } from '@/components/issue/SubtasksPanel';
import { TimeTrackingPanel } from '@/components/issue/TimeTrackingPanel';
import { WatchersPanel } from '@/components/issue/WatchersPanel';
import { ROUTES } from '@/constants/routes.constants';
import { useIssue } from '@/hooks/useIssue';
import { useProject } from '@/hooks/useProject';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { issueApi } from '@/services/issue.service';
import type { RichTextDoc } from '@/types/issue.types';
import { resolveFileUrl } from '@/utils/resolveFileUrl.util';

interface IssueQuickViewDrawerProps {
  issueId: string | null;
  workspaceId: string;
  projectId: string;
  onClose: () => void;
  /** Called after an in-drawer mutation (status/priority/delete/etc.) so the list behind it can refresh. */
  onChanged?: () => void;
}

/**
 * A slide-over "fast preview" of an issue — everything the full detail
 * page (`issues/[issueId]/page.tsx`) shows, reflowed into a narrower
 * two-column drawer so a row can be inspected/edited without leaving the
 * list. The full page stays the primary, linkable view (the row's
 * key/title still navigate there); this is purely a faster alternative
 * opened from a dedicated preview action, not a replacement.
 */
export function IssueQuickViewDrawer({
  issueId,
  workspaceId,
  projectId,
  onClose,
  onChanged,
}: IssueQuickViewDrawerProps) {
  const router = useRouter();
  const { data: issue, refetch } = useIssue(issueId);
  const { data: project } = useProject(projectId);
  const { statuses, priorities, labels } = useProjectTaxonomy(projectId);
  const { data: membersPage } = useProjectMembers(projectId, { limit: 100 });

  const [description, setDescription] = useState<RichTextDoc | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDescription(issue?.description ?? null);
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [issue?.id]);

  const handleChanged = () => {
    refetch();
    onChanged?.();
  };

  const saveDescription = (doc: RichTextDoc, text: string) => {
    setDescription(doc);
    if (!issue) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      await issueApi.update(issue.id, { description: doc, descriptionText: text });
      handleChanged();
    }, 900);
  };

  const canEdit = project?.myPermissions.includes('issue:edit') ?? false;
  const canDelete = project?.myPermissions.includes('issue:delete') ?? false;
  const members = membersPage?.items.map((member) => member.user) ?? [];

  return (
    <Drawer
      open={issueId !== null}
      onClose={onClose}
      width="min(920px, 100vw)"
      title="Issue Details"
      destroyOnHidden
    >
      {!issue || !project ? (
        <Loader />
      ) : (
        <Row gutter={24}>
          <Col xs={24} lg={15}>
            <IssueDetailHeader
              issue={issue}
              workspaceId={workspaceId}
              canEdit={canEdit}
              canDelete={canDelete}
              onChanged={handleChanged}
              onDeleted={() => {
                onClose();
                onChanged?.();
              }}
            />

            <div style={{ marginTop: 16, marginBottom: 20 }}>
              <RichTextEditor
                value={description}
                onChange={saveDescription}
                mentionCandidates={members}
                placeholder="Describe the issue in detail…"
                onUploadImage={async (file) => {
                  const attachment = await issueApi.uploadAttachment(issue.id, file);
                  return resolveFileUrl(attachment.fileUrl);
                }}
                minHeight={120}
              />
            </div>

            <Tabs
              items={[
                {
                  key: 'checklist',
                  label: 'Checklist',
                  children: <ChecklistPanel issueId={issue.id} />,
                },
                {
                  key: 'subtasks',
                  label: `Sub-tasks (${issue.subtaskCount})`,
                  children: (
                    <SubtasksPanel
                      parentIssueId={issue.id}
                      projectId={projectId}
                      workspaceId={workspaceId}
                    />
                  ),
                },
                {
                  key: 'relations',
                  label: 'Relationships & Links',
                  children: (
                    <RelationsPanel issueId={issue.id} workspaceId={workspaceId} projectId={projectId} />
                  ),
                },
                {
                  key: 'comments',
                  label: `Comments (${issue.commentCount})`,
                  children: <CommentThread issueId={issue.id} mentionCandidates={members} />,
                },
              ]}
            />

            <div style={{ marginTop: 8 }}>
              <button
                type="button"
                onClick={() => {
                  router.push(ROUTES.issueDetail(workspaceId, projectId, issue.id));
                  onClose();
                }}
                style={{
                  border: 'none',
                  background: 'none',
                  color: 'var(--tf-color-primary)',
                  fontSize: 12.5,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                Open full page →
              </button>
            </div>
          </Col>

          <Col xs={24} lg={9}>
            <IssueSidebarFields
              issue={issue}
              projectId={projectId}
              statuses={statuses}
              priorities={priorities}
              labels={labels}
              canEdit={canEdit}
              onChanged={handleChanged}
            />

            <div style={{ marginTop: 20 }}>
              <TimeTrackingPanel
                issueId={issue.id}
                originalEstimateMinutes={issue.originalEstimateMinutes}
                remainingEstimateMinutes={issue.remainingEstimateMinutes}
                loggedMinutes={issue.loggedMinutes}
                onLogged={handleChanged}
              />
            </div>

            <div style={{ marginTop: 20 }}>
              <WatchersPanel issueId={issue.id} />
            </div>
          </Col>
        </Row>
      )}
    </Drawer>
  );
}
