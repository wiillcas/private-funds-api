import { createApp } from './app';
import { getEnv } from './lib/env';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';
import { deleteExpiredIdempotencyRecords } from './services/idempotency.service';

async function main() {
  const env = getEnv();
  await deleteExpiredIdempotencyRecords();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'Server listening');
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down');
    server.close(() => {
      void prisma.$disconnect().then(() => process.exit(0));
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

void main();
