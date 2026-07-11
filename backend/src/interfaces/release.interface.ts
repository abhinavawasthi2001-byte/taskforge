import type { ReleaseStatus } from '@/constants/sprint.constants';
import type { IssueListItemDto, UserSummaryDto } from '@/interfaces/issue.interface';

export interface ReleaseDto {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  version: string;
  description: string;
  targetDate: string | null;
  releasedAt: string | null;
  status: ReleaseStatus;
  createdBy: UserSummaryDto;
  issueCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReleaseNoteDto {
  id: string;
  releaseId: string;
  content: Record<string, unknown> | null;
  contentText: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface ReleaseDetailDto {
  release: ReleaseDto;
  note: ReleaseNoteDto | null;
  issues: IssueListItemDto[];
}

export interface VersionDto {
  id: string;
  projectId: string;
  name: string;
  description: string;
  releaseId: string | null;
  isReleased: boolean;
  releaseDate: string | null;
  order: number;
  /** Computed via a free-text match against `Issue.version`/`Issue.fixVersion` — `Version` has no hard FK to `Issue`. */
  issueCount: number;
  createdAt: string;
  updatedAt: string;
}
