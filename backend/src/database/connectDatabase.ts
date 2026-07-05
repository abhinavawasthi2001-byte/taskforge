import mongoose from 'mongoose';

import { env } from '@/config/env.config';
import { logger } from '@/utils/logger.util';

/**
 * Opens the single shared Mongoose connection used by every model.
 * Called once at server startup; rejects (rather than retrying forever)
 * so the process can exit and be restarted by the orchestrator/nodemon.
 */
export async function connectDatabase(): Promise<void> {
  mongoose.connection.on('connected', () => {
    logger.info('MongoDB connection established');
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB connection lost');
  });

  mongoose.connection.on('error', (error) => {
    logger.error('MongoDB connection error', error);
  });

  await mongoose.connect(env.mongoUri);
}
