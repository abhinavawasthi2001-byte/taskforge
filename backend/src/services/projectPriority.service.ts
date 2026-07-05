import { Types } from 'mongoose';

import type { ProjectPriorityDto } from '@/interfaces/project.interface';
import { projectPriorityRepository } from '@/repositories/projectPriority.repository';
import { ApiError } from '@/utils/ApiError.util';
import { toProjectPriorityDto } from '@/utils/projectMapper.util';
import type {
  CreateProjectPriorityInput,
  UpdateProjectPriorityInput,
} from '@/validators/project.validators';

export const projectPriorityService = {
  async list(projectId: string): Promise<ProjectPriorityDto[]> {
    const priorities = await projectPriorityRepository.listForProject(projectId);
    return priorities.map(toProjectPriorityDto);
  },

  async create(projectId: string, input: CreateProjectPriorityInput): Promise<ProjectPriorityDto> {
    const priorities = await projectPriorityRepository.listForProject(projectId);
    const order = input.order ?? priorities.length;
    const priority = await projectPriorityRepository.create({
      projectId: new Types.ObjectId(projectId),
      name: input.name,
      color: input.color,
      order,
    });
    return toProjectPriorityDto(priority);
  },

  async update(
    projectId: string,
    priorityId: string,
    input: UpdateProjectPriorityInput,
  ): Promise<ProjectPriorityDto> {
    const existing = await projectPriorityRepository.findById(priorityId);
    if (!existing || existing.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Priority not found');
    }

    const updated = await projectPriorityRepository.updateById(priorityId, input);
    if (!updated) {
      throw new ApiError(404, 'Priority not found');
    }
    return toProjectPriorityDto(updated);
  },

  async remove(projectId: string, priorityId: string): Promise<void> {
    const existing = await projectPriorityRepository.findById(priorityId);
    if (!existing || existing.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Priority not found');
    }
    await projectPriorityRepository.deleteById(priorityId);
  },
};
