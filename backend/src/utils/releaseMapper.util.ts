import type { ReleaseDto, ReleaseNoteDto, VersionDto } from '@/interfaces/release.interface';
import { toUserSummaryDto } from '@/utils/issueMapper.util';
import type { IRelease } from '@/models/release.model';
import type { IReleaseNote } from '@/models/releaseNote.model';
import type { IUser } from '@/models/user.model';
import type { IVersion } from '@/models/version.model';

export function toReleaseDto(release: IRelease, createdBy: IUser, issueCount: number): ReleaseDto {
  return {
    id: release._id.toString(),
    workspaceId: release.workspaceId.toString(),
    projectId: release.projectId.toString(),
    name: release.name,
    version: release.version,
    description: release.description,
    targetDate: release.targetDate ? release.targetDate.toISOString() : null,
    releasedAt: release.releasedAt ? release.releasedAt.toISOString() : null,
    status: release.status,
    createdBy: toUserSummaryDto(createdBy),
    issueCount,
    createdAt: release.createdAt.toISOString(),
    updatedAt: release.updatedAt.toISOString(),
  };
}

export function toReleaseNoteDto(note: IReleaseNote): ReleaseNoteDto {
  return {
    id: note._id.toString(),
    releaseId: note.releaseId.toString(),
    content: note.content,
    contentText: note.contentText,
    isPublished: note.isPublished,
    publishedAt: note.publishedAt ? note.publishedAt.toISOString() : null,
    updatedAt: note.updatedAt.toISOString(),
  };
}

export function toVersionDto(version: IVersion, issueCount: number): VersionDto {
  return {
    id: version._id.toString(),
    projectId: version.projectId.toString(),
    name: version.name,
    description: version.description,
    releaseId: version.releaseId ? version.releaseId.toString() : null,
    isReleased: version.isReleased,
    releaseDate: version.releaseDate ? version.releaseDate.toISOString() : null,
    order: version.order,
    issueCount,
    createdAt: version.createdAt.toISOString(),
    updatedAt: version.updatedAt.toISOString(),
  };
}
