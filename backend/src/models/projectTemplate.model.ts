import { Schema, model, type Document, type Types } from 'mongoose';

import type { StatusCategory } from '@/constants/project.constants';

interface TemplateLabelSeed {
  name: string;
  color: string;
}

interface TemplateStatusSeed {
  name: string;
  color: string;
  category: StatusCategory;
  order: number;
}

interface TemplatePrioritySeed {
  name: string;
  color: string;
  order: number;
}

/**
 * Read-only reference data, not user-editable via the API in this phase.
 * Seeded at boot from `constants/projectTemplates.constants.ts` (see
 * `seeds/projectTemplate.seed.ts`) and applied at project-creation time to
 * pre-populate that project's labels/statuses/priorities.
 */
export interface IProjectTemplate extends Document<Types.ObjectId> {
  key: string;
  name: string;
  description: string;
  icon: string;
  labels: TemplateLabelSeed[];
  statuses: TemplateStatusSeed[];
  priorities: TemplatePrioritySeed[];
  createdAt: Date;
  updatedAt: Date;
}

const projectTemplateSchema = new Schema<IProjectTemplate>(
  {
    key: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    icon: { type: String, default: 'FileText' },
    labels: { type: [{ name: String, color: String }], default: [] },
    statuses: {
      type: [{ name: String, color: String, category: String, order: Number }],
      default: [],
    },
    priorities: { type: [{ name: String, color: String, order: Number }], default: [] },
  },
  { timestamps: true },
);

export const ProjectTemplateModel = model<IProjectTemplate>(
  'ProjectTemplate',
  projectTemplateSchema,
);
