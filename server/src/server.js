import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getEnv } from './config/env.js';
import { startReminderWorker } from './services/reminders/scheduler.service.js';

const KEEP_ALIVE_INTERVAL_MS = 14 * 60 * 1000;

function startKeepAlive(externalUrl) {
  if (!externalUrl) return () => {};

  const healthUrl = `${externalUrl.replace(/\/$/, '')}/api/health`;
  const timer = setInterval(() => {
    fetch(healthUrl).catch(() => {});
  }, KEEP_ALIVE_INTERVAL_MS);

  return () => clearInterval(timer);
}

async function startServer() {
  const env = getEnv();

  await connectDatabase(env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const app = createApp(env);
  const stopReminderWorker = startReminderWorker({ env });
  const stopKeepAlive =
    env.NODE_ENV === 'production'
      ? startKeepAlive(process.env.RENDER_EXTERNAL_URL)
      : () => {};

  const server = app.listen(env.PORT, () => {
    console.log(`CommitMate API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    stopKeepAlive();
    stopReminderWorker();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((error) => {
  console.error('Failed to start CommitMate server:', error.message);
  process.exit(1);
});
