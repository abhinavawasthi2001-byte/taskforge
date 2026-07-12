import http from 'node:http';

import { createApp } from '@/app';
import { env } from '@/config/env.config';
import { connectDatabase } from '@/database/connectDatabase';
import { seedProjectTemplates } from '@/seeds/projectTemplate.seed';
import { startDigestScheduler } from '@/services/digest.service';
import { initSocket } from '@/socket/socketManager';
import { logger } from '@/utils/logger.util';

async function bootstrap(): Promise<void> {
  await connectDatabase();
  await seedProjectTemplates();

  const app = createApp();
  // A plain http.Server wraps the Express app so Socket.IO (Phase 5's
  // real-time layer) can share the same port instead of needing a
  // second listener — Express itself never learns this happened.
  const httpServer = http.createServer(app);
  initSocket(httpServer);
  startDigestScheduler();

  httpServer.listen(env.port, () => {
    logger.info(`Server listening on port ${env.port} [${env.nodeEnv}]`);
  });
}

bootstrap().catch((error) => {
  logger.error('Failed to start server', error);
  process.exit(1);
});
