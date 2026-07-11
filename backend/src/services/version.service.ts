import { Types } from 'mongoose';

import type { VersionDto } from '@/interfaces/release.interface';
import { issueRepository } from '@/repositories/issue.repository';
import { versionRepository } from '@/repositories/version.repository';
import { ApiError } from '@/utils/ApiError.util';
import { toVersionDto } from '@/utils/releaseMapper.util';
import type { CreateVersionInput, UpdateVersionInput } from '@/validators/project.validators';

export const versionService = {
  async list(projectId: string): Promise<VersionDto[]> {
    const versions = await versionRepository.listForProject(projectId);
    return Promise.all(
      versions.map(async (version) => {
        const issueCount = await issueRepository.countByVersionName(projectId, version.name);
        return toVersionDto(version, issueCount);
      }),
    );
  },

  async create(projectId: string, input: CreateVersionInput): Promise<VersionDto> {
    const existing = await versionRepository.findByProjectAndName(projectId, input.name);
    if (existing) {
      throw new ApiError(409, 'A version with this name already exists in this project');
    }

    const version = await versionRepository.create({
      projectId: new Types.ObjectId(projectId),
      name: input.name,
      description: input.description ?? '',
      releaseDate: input.releaseDate ? new Date(input.releaseDate) : null,
    });

    return toVersionDto(version, 0);
  },

  async update(projectId: string, versionId: string, input: UpdateVersionInput): Promise<VersionDto> {
    const version = await versionRepository.findById(versionId);
    if (!version || version.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Version not found');
    }

    if (input.name) {
      const existing = await versionRepository.findByProjectAndName(projectId, input.name);
      if (existing && existing._id.toString() !== versionId) {
        throw new ApiError(409, 'A version with this name already exists in this project');
      }
    }

    const update: Record<string, unknown> = { ...input };
    if (input.releaseId !== undefined) {
      update.releaseId = input.releaseId ? new Types.ObjectId(input.releaseId) : null;
    }
    if (input.releaseDate !== undefined) {
      update.releaseDate = input.releaseDate ? new Date(input.releaseDate) : null;
    }

    const updated = await versionRepository.updateById(versionId, update);
    if (!updated) throw new ApiError(404, 'Version not found');

    const issueCount = await issueRepository.countByVersionName(projectId, updated.name);
    return toVersionDto(updated, issueCount);
  },

  async remove(projectId: string, versionId: string): Promise<void> {
    const version = await versionRepository.findById(versionId);
    if (!version || version.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Version not found');
    }
    await versionRepository.deleteById(versionId);
  },
};
