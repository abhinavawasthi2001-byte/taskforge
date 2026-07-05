import { ProjectTemplateModel, type IProjectTemplate } from '@/models/projectTemplate.model';

export const projectTemplateRepository = {
  list(): Promise<IProjectTemplate[]> {
    return ProjectTemplateModel.find().sort({ name: 1 }).exec();
  },

  findByKey(key: string): Promise<IProjectTemplate | null> {
    return ProjectTemplateModel.findOne({ key }).exec();
  },
};
