import { Types } from 'mongoose';

import type { ProjectStatusDto } from '@/interfaces/project.interface';
import { projectStatusRepository } from '@/repositories/projectStatus.repository';
import { ApiError } from '@/utils/ApiError.util';
import { toProjectStatusDto } from '@/utils/projectMapper.util';
import type {
  CreateProjectStatusInput,
  UpdateProjectStatusInput,
} from '@/validators/project.validators';

export const projectStatusService = {
  async list(projectId: string): Promise<ProjectStatusDto[]> {
    const statuses = await projectStatusRepository.listForProject(projectId);
    return statuses.map(toProjectStatusDto);
  },

  async create(projectId: string, input: CreateProjectStatusInput): Promise<ProjectStatusDto> {
    const order = input.order ?? (await projectStatusRepository.countForProject(projectId));
    const status = await projectStatusRepository.create({
      projectId: new Types.ObjectId(projectId),
      name: input.name,
      color: input.color,
      category: input.category,
      order,
    });
    return toProjectStatusDto(status);
  },

  async update(
    projectId: string,
    statusId: string,
    input: UpdateProjectStatusInput,
  ): Promise<ProjectStatusDto> {
    const existing = await projectStatusRepository.findById(statusId);
    if (!existing || existing.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Status not found');
    }

    const updated = await projectStatusRepository.updateById(statusId, input);
    if (!updated) {
      throw new ApiError(404, 'Status not found');
    }
    return toProjectStatusDto(updated);
  },

  async remove(projectId: string, statusId: string): Promise<void> {
    const existing = await projectStatusRepository.findById(statusId);
    if (!existing || existing.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Status not found');
    }
    await projectStatusRepository.deleteById(statusId);
  },
};
