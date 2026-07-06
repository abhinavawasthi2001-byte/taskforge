import { releaseRepository } from '@/repositories/release.repository';
import { versionRepository } from '@/repositories/version.repository';
import { releaseNoteRepository } from '@/repositories/releaseNote.repository';
import { type IVersion } from '@/models/version.model';
import { type IRelease } from '@/models/release.model';
import { IssueModel } from '@/models/issue.model';
import { ApiError } from '@/utils/ApiError.util';

export const releaseService = {
  // ── Version Registry CRUD ──────────────────────────────────────────────────

  async createVersion(data: Partial<IVersion>): Promise<IVersion> {
    if (!data.projectId) throw new ApiError(422, 'projectId is required');
    if (!data.name) throw new ApiError(422, 'Version name (semver) is required');

    // Basic SemVer regex check e.g. "1.0.0"
    const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/;
    if (!semverRegex.test(data.name)) {
      throw new ApiError(422, 'Version name must follow semantic versioning conventions (X.Y.Z)');
    }

    return versionRepository.create(data);
  },

  async listVersions(projectId: string): Promise<IVersion[]> {
    return versionRepository.findByProject(projectId);
  },

  async updateVersion(id: string, data: Partial<IVersion>): Promise<IVersion> {
    const version = await versionRepository.findById(id);
    if (!version) throw new ApiError(404, 'Version not found');

    const updated = await versionRepository.updateById(id, { $set: data });
    return updated!;
  },

  async deleteVersion(id: string): Promise<void> {
    const version = await versionRepository.findById(id);
    if (!version) throw new ApiError(404, 'Version not found');

    // Unlink version references in issues
    await IssueModel.updateMany({ fixVersion: version.name }, { $set: { fixVersion: null } }).exec();

    await versionRepository.deleteById(id);
  },

  // ── Release CRUD ──────────────────────────────────────────────────────────

  async createRelease(data: Partial<IRelease>): Promise<IRelease> {
    if (!data.projectId) throw new ApiError(422, 'projectId is required');
    if (!data.name) throw new ApiError(422, 'Release name is required');

    return releaseRepository.create(data);
  },

  async listReleases(projectId: string): Promise<IRelease[]> {
    return releaseRepository.findByProject(projectId);
  },

  async updateRelease(id: string, data: Partial<IRelease>): Promise<IRelease> {
    const release = await releaseRepository.findById(id);
    if (!release) throw new ApiError(404, 'Release not found');

    const updated = await releaseRepository.updateById(id, { $set: data });
    return updated!;
  },

  async deleteRelease(id: string): Promise<void> {
    const release = await releaseRepository.findById(id);
    if (!release) throw new ApiError(404, 'Release not found');

    await releaseNoteRepository.deleteByRelease(id);
    await releaseRepository.deleteById(id);
  },

  async publishRelease(id: string, notesContent?: string): Promise<IRelease> {
    const release = await releaseRepository.findById(id);
    if (!release) throw new ApiError(404, 'Release not found');
    if (release.status === 'released') throw new ApiError(400, 'Release is already published');

    // If release note content is provided, save it
    if (notesContent) {
      await releaseNoteRepository.save(id, notesContent);
    }

    // Set linked version status to 'released'
    if (release.versionId) {
      await versionRepository.updateById(release.versionId, {
        $set: { status: 'released', releaseDate: new Date() },
      });
    }

    return releaseRepository.updateById(id, {
      $set: {
        status: 'released',
        releasedAt: new Date(),
      },
    }).then((r) => r!);
  },
};
