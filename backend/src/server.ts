import { createServer } from 'node:http';

import { createApp } from '@/app';
import { env } from '@/config/env.config';
import { connectDatabase } from '@/database/connectDatabase';
import { seedProjectTemplates } from '@/seeds/projectTemplate.seed';
import { initSocketServer } from '@/socket/socketServer';
import { logger } from '@/utils/logger.util';

async function bootstrap(): Promise<void> {
  await connectDatabase();
  await seedProjectTemplates();

  const app = createApp();
  const server = createServer(app);

  initSocketServer(server, env.clientOrigin);

  server.listen(env.port, () => {
    logger.info(`Server listening on port ${env.port} [${env.nodeEnv}]`);
  });
}

bootstrap().catch((error) => {
  logger.error('Failed to start server', error);
  process.exit(1);
});
