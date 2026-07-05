import type { ProjectTemplateDto } from '@/interfaces/project.interface';
import { projectTemplateRepository } from '@/repositories/projectTemplate.repository';
import { toProjectTemplateDto } from '@/utils/projectMapper.util';

/** Read-only — templates are seeded at boot (see seeds/projectTemplate.seed.ts), not user-authored. */
export const projectTemplateService = {
  async list(): Promise<ProjectTemplateDto[]> {
    const templates = await projectTemplateRepository.list();
    return templates.map(toProjectTemplateDto);
  },
};
