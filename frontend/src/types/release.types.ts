import type { IssueListItem, RichTextDoc } from '@/types/issue.types';

export const RELEASE_STATUSES = ['upcoming', 'released', 'cancelled'] as const;
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];

export interface Release {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  version: string;
  description: string;
  targetDate: string | null;
  releasedAt: string | null;
  status: ReleaseStatus;
  createdBy: { id: string; firstName: string; lastName: string; email: string; avatarUrl: string | null };
  issueCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReleaseNote {
  id: string;
  releaseId: string;
  content: RichTextDoc | null;
  contentText: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface ReleaseDetail {
  release: Release;
  note: ReleaseNote | null;
  issues: IssueListItem[];
}
