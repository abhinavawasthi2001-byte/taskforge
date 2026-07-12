import { Types } from 'mongoose';

import type { CursorPageDto } from '@/interfaces/issue.interface';
import type { ReleaseDetailDto, ReleaseDto, ReleaseNoteDto } from '@/interfaces/release.interface';
import { issueRepository } from '@/repositories/issue.repository';
import { projectRepository } from '@/repositories/project.repository';
import { releaseIssueRepository } from '@/repositories/releaseIssue.repository';
import { releaseNoteRepository } from '@/repositories/releaseNote.repository';
import { releaseRepository } from '@/repositories/release.repository';
import { userRepository } from '@/repositories/user.repository';
import { collabNotificationsService } from '@/services/collabNotifications.service';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toIssueListItemDto } from '@/utils/issueMapper.util';
import { toReleaseDto, toReleaseNoteDto } from '@/utils/releaseMapper.util';
import type {
  AttachReleaseIssueInput,
  CreateReleaseInput,
  ListReleasesQuery,
  UpdateReleaseInput,
  UpsertReleaseNoteInput,
} from '@/validators/release.validators';

async function toReleaseDtoResolved(release: Awaited<ReturnType<typeof releaseRepository.findById>>): Promise<ReleaseDto> {
  if (!release) throw new ApiError(404, 'Release not found');
  const [createdBy, issueCount] = await Promise.all([
    userRepository.findById(release.createdBy),
    releaseIssueRepository.countForRelease(release._id),
  ]);
  if (!createdBy) throw new ApiError(500, 'Release creator could not be resolved');
  return toReleaseDto(release, createdBy, issueCount);
}

export const releaseService = {
  async create(userId: string, projectId: string, input: CreateReleaseInput): Promise<ReleaseDto> {
    const project = await projectRepository.findById(projectId);
    if (!project) throw new ApiError(404, 'Project not found');

    const release = await releaseRepository.create({
      workspaceId: project.workspaceId,
      projectId: project._id,
      name: input.name,
      version: input.version,
      description: input.description ?? '',
      targetDate: input.targetDate ? new Date(input.targetDate) : null,
      createdBy: new Types.ObjectId(userId),
    });

    return toReleaseDtoResolved(release);
  },

  async getById(releaseId: string): Promise<ReleaseDetailDto> {
    const release = await releaseRepository.findById(releaseId);
    if (!release) throw new ApiError(404, 'Release not found');

    const [releaseDto, note, releaseIssues] = await Promise.all([
      toReleaseDtoResolved(release),
      releaseNoteRepository.findByReleaseId(releaseId),
      releaseIssueRepository.listForRelease(releaseId),
    ]);

    const issueIds = releaseIssues.map((ri) => ri.issueId.toString());
    const issues = await issueRepository.findManyByIds(issueIds);
    const userIds = [
      ...new Set(issues.flatMap((issue) => [issue.reporterId.toString(), issue.assigneeId?.toString()])),
    ].filter((id): id is string => !!id);
    const users = await userRepository.findManyByIds(userIds);
    const usersById = new Map(users.map((user) => [user._id.toString(), user]));

    return {
      release: releaseDto,
      note: note ? toReleaseNoteDto(note) : null,
      issues: issues.map((issue) => toIssueListItemDto(issue, usersById)),
    };
  },

  async list(projectId: string, input: ListReleasesQuery): Promise<CursorPageDto<ReleaseDto>> {
    const limit = resolveLimit(input.limit);
    const page = await releaseRepository.list(projectId, {
      status: input.status,
      cursor: input.cursor,
      limit,
    });
    const items = await Promise.all(page.items.map((release) => toReleaseDtoResolved(release)));
    return { items, nextCursor: page.nextCursor };
  },

  async update(
    releaseId: string,
    input: UpdateReleaseInput,
    actorUserId?: string,
  ): Promise<ReleaseDto> {
    const existing = await releaseRepository.findById(releaseId);
    const update: Record<string, unknown> = { ...input };
    if (input.targetDate !== undefined) {
      update.targetDate = input.targetDate ? new Date(input.targetDate) : null;
    }
    if (input.status === 'released') {
      update.releasedAt = new Date();
    }
    const updated = await releaseRepository.updateById(releaseId, update);

    // Phase 9: publishing (any status → released transition) notifies every
    // project member through the preference-gated dispatcher.
    if (actorUserId && updated && input.status === 'released' && existing?.status !== 'released') {
      await collabNotificationsService.onReleasePublished(updated, actorUserId);
    }

    return toReleaseDtoResolved(updated);
  },

  async remove(releaseId: string): Promise<void> {
    await Promise.all([
      releaseNoteRepository.deleteByReleaseId(releaseId),
      releaseIssueRepository.deleteAllForRelease(releaseId),
    ]);
    await releaseRepository.deleteById(releaseId);
  },

  // ── Release notes ────────────────────────────────────────────────────

  async getNote(releaseId: string): Promise<ReleaseNoteDto | null> {
    const note = await releaseNoteRepository.findByReleaseId(releaseId);
    return note ? toReleaseNoteDto(note) : null;
  },

  async upsertNote(releaseId: string, input: UpsertReleaseNoteInput): Promise<ReleaseNoteDto> {
    const update: Record<string, unknown> = {
      content: input.content,
      contentText: input.contentText,
    };
    if (input.isPublished !== undefined) {
      update.isPublished = input.isPublished;
      update.publishedAt = input.isPublished ? new Date() : null;
    }
    const note = await releaseNoteRepository.upsert(releaseId, {
      $set: update,
      $setOnInsert: { releaseId: new Types.ObjectId(releaseId) },
    });
    return toReleaseNoteDto(note);
  },

  // ── Attached issues ──────────────────────────────────────────────────

  async attachIssue(releaseId: string, input: AttachReleaseIssueInput): Promise<void> {
    const release = await releaseRepository.findById(releaseId);
    if (!release) throw new ApiError(404, 'Release not found');
    const issue = await issueRepository.findById(input.issueId);
    if (!issue) throw new ApiError(404, 'Issue not found');
    await releaseIssueRepository.attach(releaseId, input.issueId, release.projectId);
  },

  async detachIssue(releaseId: string, issueId: string): Promise<void> {
    await releaseIssueRepository.detach(releaseId, issueId);
  },
};
