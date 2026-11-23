import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createOriginGuard } from './middleware/auth.middleware.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { createAiRouter } from './routes/ai.routes.js';
import { createAudioRouter } from './routes/audio.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createCommitmentRouter } from './routes/commitment.routes.js';
import healthRouter from './routes/health.routes.js';
import { createReminderRouter } from './routes/reminder.routes.js';

export function createApp(env) {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(cookieParser());
  app.use(createOriginGuard(env));

  app.use('/api/audio', createAudioRouter(env));
  app.use(express.json({ limit: '16kb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/auth', createAuthRouter(env));
  app.use('/api/commitments', createCommitmentRouter(env));
  app.use('/api/ai', createAiRouter(env));
  app.use('/api/reminders', createReminderRouter(env));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
