import { PROJECT_TEMPLATES } from '@/constants/projectTemplates.constants';
import { ProjectTemplateModel } from '@/models/projectTemplate.model';
import { logger } from '@/utils/logger.util';

/**
 * Idempotent upsert-by-`key`, run once at server startup (see
 * `server.ts`). Safe to run on every boot: existing templates are
 * overwritten with the current constant definitions (so editing
 * `projectTemplates.constants.ts` and restarting is how templates are
 * updated), and it never touches `Project` documents already created
 * from a template.
 */
export async function seedProjectTemplates(): Promise<void> {
  await Promise.all(
    PROJECT_TEMPLATES.map((template) =>
      ProjectTemplateModel.findOneAndUpdate(
        { key: template.key },
        {
          name: template.name,
          description: template.description,
          icon: template.icon,
          labels: template.labels,
          statuses: template.statuses,
          priorities: template.priorities,
        },
        { upsert: true, new: true },
      ).exec(),
    ),
  );

  logger.info(`Seeded ${PROJECT_TEMPLATES.length} project templates`);
}
