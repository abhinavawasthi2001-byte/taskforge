import { Types } from 'mongoose';

import type { ProjectLabelDto } from '@/interfaces/project.interface';
import { projectLabelRepository } from '@/repositories/projectLabel.repository';
import { ApiError } from '@/utils/ApiError.util';
import { toProjectLabelDto } from '@/utils/projectMapper.util';
import type {
  CreateProjectLabelInput,
  UpdateProjectLabelInput,
} from '@/validators/project.validators';

export const projectLabelService = {
  async list(projectId: string): Promise<ProjectLabelDto[]> {
    const labels = await projectLabelRepository.listForProject(projectId);
    return labels.map(toProjectLabelDto);
  },

  async create(projectId: string, input: CreateProjectLabelInput): Promise<ProjectLabelDto> {
    const existing = await projectLabelRepository.findByProjectAndName(projectId, input.name);
    if (existing) {
      throw new ApiError(409, 'A label with this name already exists in this project');
    }

    const label = await projectLabelRepository.create({
      projectId: new Types.ObjectId(projectId),
      name: input.name,
      color: input.color,
      description: input.description ?? '',
    });

    return toProjectLabelDto(label);
  },

  async update(
    projectId: string,
    labelId: string,
    input: UpdateProjectLabelInput,
  ): Promise<ProjectLabelDto> {
    const label = await projectLabelRepository.findById(labelId);
    if (!label || label.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Label not found');
    }

    if (input.name) {
      const existing = await projectLabelRepository.findByProjectAndName(projectId, input.name);
      if (existing && existing._id.toString() !== labelId) {
        throw new ApiError(409, 'A label with this name already exists in this project');
      }
    }

    const updated = await projectLabelRepository.updateById(labelId, input);
    if (!updated) {
      throw new ApiError(404, 'Label not found');
    }
    return toProjectLabelDto(updated);
  },

  async remove(projectId: string, labelId: string): Promise<void> {
    const label = await projectLabelRepository.findById(labelId);
    if (!label || label.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Label not found');
    }
    await projectLabelRepository.deleteById(labelId);
  },
};
