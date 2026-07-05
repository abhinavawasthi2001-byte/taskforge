import { createApp } from '@/app';
import { env } from '@/config/env.config';
import { connectDatabase } from '@/database/connectDatabase';
import { logger } from '@/utils/logger.util';

async function bootstrap(): Promise<void> {
  await connectDatabase();

  const app = createApp();

  app.listen(env.port, () => {
    logger.info(`Server listening on port ${env.port} [${env.nodeEnv}]`);
  });
}

bootstrap().catch((error) => {
  logger.error('Failed to start server', error);
  process.exit(1);
});
