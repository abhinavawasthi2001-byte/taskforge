import path from 'node:path';

import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Application } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { env, isProduction } from '@/config/env.config';
import { errorHandler } from '@/middlewares/errorHandler.middleware';
import { notFoundHandler } from '@/middlewares/notFoundHandler.middleware';
import { apiRateLimiter } from '@/middlewares/rateLimit.middleware';
import { sanitizeRequest } from '@/middlewares/sanitize.middleware';
import routes from '@/routes/index.routes';
// Side-effect imports: register the `req.workspaceMember`/`validatedQuery`
// and `req.project`/`req.projectMember` global Express.Request
// augmentations. Every other reference to these modules is `import type`,
// which TypeScript erases entirely — under ts-node's lazy, require-order-
// dependent compilation (unlike `tsc`'s whole-program pass, which sees it
// regardless), the ambient declaration never registers unless something
// actually executes a real import of it.
import '@/types/workspace.types';
import '@/types/project.types';
import '@/types/issue.types';
import '@/types/board.types';
import '@/types/sprint.types';
import '@/types/release.types';

/**
 * Builds and configures the Express application. Kept separate from
 * `server.ts` so the app instance can be imported directly in tests
 * without binding a port.
 */
export function createApp(): Application {
  const app = express();

  // Behind a reverse proxy in production, trust it so req.ip is the real
  // client address (rate limiting and session records depend on it).
  if (isProduction) {
    app.set('trust proxy', 1);
  }

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(morgan(isProduction ? 'combined' : 'dev'));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  // Locally-stored avatars (dev storage driver).
  app.use('/uploads', express.static(path.resolve(env.uploadDir)));

  app.use('/api', apiRateLimiter, routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
