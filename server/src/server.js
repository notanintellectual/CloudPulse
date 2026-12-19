import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, validateEnv } from './config/env.js';
import { startWorker, stopWorker } from './services/monitorWorker.js';

async function bootstrap() {
  validateEnv();
  await connectDB(env.mongoUri);
  console.log('[DB] Connected to MongoDB');

  const server = app.listen(env.port, () => {
    console.log(`[API] CloudPulse listening on http://localhost:${env.port}`);
  });

  startWorker();
  console.log(`[Worker] Scheduled with cron "${env.checkIntervalCron}"`);

  const shutdown = async (signal) => {
    console.log(`\n[Shutdown] Received ${signal}. Closing cleanly...`);
    stopWorker();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[BootstrapError]', err);
  process.exit(1);
});
